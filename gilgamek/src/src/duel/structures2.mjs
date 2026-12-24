// The mason's yard for structures.mjs: solids written straight into arrays (much quicker than merging Three.js geometries), and the
// shared details every building is dressed with: walls in panels, windows, doors, roofs, roof clutter, stairs, awnings, drifts.
// Frame: +x along the structure, y up, ground at 0. A wall is drawn in its own frame, facing +z, with its outer face at z = 0.
import * as T from 'three'
const {PI,sin,cos,max,min,abs,hypot,floor,round,sqrt}=Math,TAU=PI*2
export const hex=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]}
const H=o=>{for(const k in o)o[k]=Array.isArray(o[k])?o[k].map(hex):hex(o[k]);return o}
// LIT and COOL are special to the shader: a lamp and a screen
export const LIT=[1,.72,.2],COOL=[.5,.92,1]
export const K=H({RED:0xf9482c,WHITE:0xece3d6,OFF:0xcfc2b4,METAL:0x918b95,STEEL:0x6a6472,DARK:0x37313d,INK:0x2a2431,RUST:0xa6512f,ORANGE:0xe07a35,YELLOW:0xd9a03a,TEAL:0x4f8f8c,BLUE:0x33477a,NAVY:0x27345c,GREEN:0x6fae6c,LEAF:0x4d8a52,PALE:0xb9dccb,DUST:0xcfa684,SAND:0xd6b08e,DEEP:0x51303a,TRIM:0x7d4536,CHAR:0x2b2228,EMBER:0x7a3a28,
 STONES:[0xd19a74,0xe6caa6,0xbd7a57,0xdfb48c,0xb87052,0xeedcc2,0xcf9058,0xd8a08a,0xa9634c,0xe2bd94,0xc77d5e,0xd9b27c,0xe9cfb4],
 ROOFS:[0xe0bd9b,0xb4624a,0xcfa27e,0x9c5b4a,0xd9b08d,0x6f7f7c,0xeadcc6,0xc48a4e,0x8a6a62],
 TRIMS:[0x7d4536,0x5e3a3a,0x94583c,0xe9d8bf,0x6b4a44],
 CLOTHS:[0xa6512f,0x4f8f8c,0xd9a03a,0xb23a34,0x5f6f9a,0xe6d2ac,0x7c8f55],
 PAINTS:[0xa6512f,0x4f8f8c,0xd9a03a,0xcfc2b4,0xe07a35,0xece3d6,0x5b6f8f,0x8c3f38]})
export function createYard(){
 // --- chance, from the seed
 let q=1;const r=()=>{q=(q+0x6D2B79F5)|0;let t=Math.imul(q^q>>>15,1|q);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
 const pick=a=>a[floor(r()*a.length)],rnd=(a,b)=>a+(b-a)*r(),ri=(a,b)=>floor(a+(b-a+1)*r()),chance=p=>r()<p
 // --- the arrays, the current frame, and the list of parts
 let P=new Float32Array(3<<17),N=new Float32Array(3<<17),C=new Float32Array(3<<17),n=0,parts=[],open=false,M=[1,0,0,0,0,1,0,0,0,0,1,0],J=1,charred=0,SD=0,fresh=false
 const room4=k=>{if((n+k)*3>P.length){const g=a=>{const b=new Float32Array(a.length*2);b.set(a);return b};P=g(P);N=g(N);C=g(C)}}
 const X=(x,y,z)=>[M[0]*x+M[1]*y+M[2]*z+M[3],M[4]*x+M[5]*y+M[6]*z+M[7],M[8]*x+M[9]*y+M[10]*z+M[11]]
 // one vertex. Colour: darker and dustier near the ground, dust lying on whatever faces up, and every part a shade of its own
 const vert=(p,nx,ny,nz,c)=>{const i=n*3;n++;P[i]=p[0];P[i+1]=p[1];P[i+2]=p[2];N[i]=nx;N[i+1]=ny;N[i+2]=nz
  if(c[0]>.99||c[2]>.99){C[i]=c[0];C[i+1]=c[1];C[i+2]=c[2];return}
  const y=p[1],lo=1-min(1,max(0,y/1.7)),v=J*(1-.13*(1-min(1,max(0,y/3.4)))),k=.36*lo*lo+(ny>.8?.13:0),D=K.DUST,b=charred*(.55+.45*r())
  for(let j=0;j<3;j++){let e=c[j]*v;e+=(D[j]-e)*k;e+=(K.CHAR[j]-e)*b;C[i+j]=min(.97,e)}}
 const tri=(a,b,d,c)=>{const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=hypot(x,y,z);if(l<1e-7)return;x/=l;y/=l;z/=l;room4(3);vert(a,x,y,z,c);vert(b,x,y,z,c);vert(d,x,y,z,c)}
 const quad=(a,b,c0,d,c)=>{tri(a,b,c0,c);tri(a,c0,d,c)}
 // --- parts. Each solid is a part unless it is drawn inside solid() or fine(), which make one part of many; fine parts are left out of the far view
 const seal=(at,sm)=>{if(n===at)return;if(sm==null){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=at*3;i<n*3;i++){const k=i%3;if(P[i]<lo[k])lo[k]=P[i];if(P[i]>hi[k])hi[k]=P[i]}const s=[0,1,2].map(k=>hi[k]-lo[k]).sort((a,b)=>b-a);sm=s[0]*s[1]<2.6?1:0}parts.push([at,n-at,sm])}
 const part=(f,sm)=>{if(open)return f();J=.93+r()*.14;const at=n;open=true;f();open=false;seal(at,sm)}
 const solid=f=>part(f,0),fine=f=>part(f,1)
 // draw f in a frame moved to x, y, z and turned: rx, then ry, then rz as in Three.js (XYZ order)
 const E=new T.Euler(),Q=new T.Matrix4()
 const tilt=(x,y,z,rx,ry,rz,f)=>{E.set(rx,ry,rz);Q.makeRotationFromEuler(E);const e=Q.elements,o=M,m=[];for(let i=0;i<3;i++){const a=o[i*4],b=o[i*4+1],c=o[i*4+2];m[i*4]=a*e[0]+b*e[1]+c*e[2];m[i*4+1]=a*e[4]+b*e[5]+c*e[6];m[i*4+2]=a*e[8]+b*e[9]+c*e[10];m[i*4+3]=a*x+b*y+c*z+o[i*4+3]}M=m;f();M=o}
 const at=(x,y,z,ry,f)=>tilt(x,y,z,0,ry,0,f)
 // --- solids. sk: faces left out, bits 1 +x, 2 -x, 4 +z, 8 -z, 16 top, 32 bottom
 // box: w along x, h up, d along z, standing on y; o.tx, o.tz shrink the top, o.ox, o.oz shift it
 const box=(w,h,d,c,x=0,y=0,z=0,ry=0,sk=32,o)=>part(()=>{const s=sin(ry),k=cos(ry),a=w/2,b=d/2,tx=o?.tx??1,tz=o?.tz??1,ox=o?.ox||0,oz=o?.oz||0,p=(u,v,e)=>X(x+u*k+v*s,y+e,z-u*s+v*k)
  const A=p(-a,b,0),B=p(a,b,0),D=p(a,-b,0),F=p(-a,-b,0),A1=p(-a*tx+ox,b*tz+oz,h),B1=p(a*tx+ox,b*tz+oz,h),D1=p(a*tx+ox,-b*tz+oz,h),F1=p(-a*tx+ox,-b*tz+oz,h)
  if(!(sk&4))quad(A,B,B1,A1,c);if(!(sk&1))quad(B,D,D1,B1,c);if(!(sk&8))quad(D,F,F1,D1,c);if(!(sk&2))quad(F,A,A1,F1,c);if(!(sk&16))quad(A1,B1,D1,F1,o?.top||c);if(!(sk&32))quad(F,D,B,A,c)})
 // a profile [[radius, height]...] from the bottom up, turned about the y axis. o: a0 and len for a slice, flat faces, cap (top), back (draw the inside too), cb (inside colour)
 const lathe=(pf,k,c,x=0,y=0,z=0,o={})=>part(()=>{const a0=o.a0||0,len=o.len??TAU,m=pf.length,flat=o.flat,pt=(i,j)=>{const a=a0+j/k*len;return X(x+cos(a)*pf[i][0],y+pf[i][1],z+sin(a)*pf[i][0])}
  const nr=[];for(let i=0;i<m;i++){const a=pf[max(0,i-1)],b=pf[min(m-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;nr.push([(b[1]-a[1])/l,-(b[0]-a[0])/l])}
  const nv=(i,j,s)=>{const a=a0+j/k*len,u=cos(a)*nr[i][0],w=nr[i][1],v=sin(a)*nr[i][0];return[(M[0]*u+M[1]*w+M[2]*v)*s,(M[4]*u+M[5]*w+M[6]*v)*s,(M[8]*u+M[9]*w+M[10]*v)*s]}
  const sm=(A,na,B,nb,D,nd,cc)=>{room4(3);vert(A,...na,cc);vert(B,...nb,cc);vert(D,...nd,cc)}
  for(let j=0;j<k;j++)for(let i=0;i<m-1;i++){const r0=pf[i][0]>1e-4,r1=pf[i+1][0]>1e-4,cc=o.band?o.band(i,j)||c:c,a=pt(i,j),b=pt(i,j+1),d=pt(i+1,j+1),e=pt(i+1,j)
   if(flat){if(r0)tri(a,d,b,cc);if(r1)tri(a,e,d,cc)}
   else{const na=nv(i,j,1),nb=nv(i,j+1,1),nd=nv(i+1,j+1,1),ne=nv(i+1,j,1);if(r0)sm(a,na,d,nd,b,nb,cc);if(r1)sm(a,na,e,ne,d,nd,cc)}
   if(o.back){const q0=o.cb||c;if(r0)tri(a,b,d,q0);if(r1)tri(a,d,e,q0)}}
  if(o.cap!==false&&pf[m-1][0]>1e-3&&len>6.2)for(let j=1;j<k-1;j++)tri(pt(m-1,0),pt(m-1,j+1),pt(m-1,j),o.top||c)
  if(o.under&&pf[0][0]>1e-3)for(let j=1;j<k-1;j++)tri(pt(0,0),pt(0,j),pt(0,j+1),c)})
 const cyl=(r1,r0,h,c,x=0,y=0,z=0,k=10,o)=>lathe([[r0,0],[r1,h]],k,c,x,y,z,o)
 const prism=(k,r1,r0,h,c,x=0,y=0,z=0,turn=0,o)=>lathe([[r0,0],[r1,h]],k,c,x,y,z,{flat:1,a0:turn,...o})
 const arc=(R,sy,m,a=0,b=PI/2)=>Array.from({length:m+1},(_,i)=>{const e=a+(b-a)*i/m;return[max(0,R*cos(e)),R*sy*sin(e)]})
 const ball=(R,c,x,y,z,k=8,m=4)=>lathe(arc(R,1,m*2>>0,-PI/2,PI/2),k,c,x,y,z,{cap:false})
 // a straight bar between two points, thickness w (w1 at the far end), k sides
 const rod=(x0,y0,z0,x1,y1,z1,w,c,k=4,w1=w,cap=false)=>part(()=>{const d=[x1-x0,y1-y0,z1-z0],l=hypot(...d)||1,e=d.map(v=>v/l),u0=abs(e[1])>.9?[1,0,0]:[0,1,0];let u=[e[1]*u0[2]-e[2]*u0[1],e[2]*u0[0]-e[0]*u0[2],e[0]*u0[1]-e[1]*u0[0]];const ul=hypot(...u);u=u.map(v=>v/ul);const v=[e[1]*u[2]-e[2]*u[1],e[2]*u[0]-e[0]*u[2],e[0]*u[1]-e[1]*u[0]],A=[],B=[]
  for(let i=0;i<k;i++){const a=(i+.5)/k*TAU,s=sin(a),o=cos(a);A.push(X(x0+(u[0]*o+v[0]*s)*w,y0+(u[1]*o+v[1]*s)*w,z0+(u[2]*o+v[2]*s)*w));B.push(X(x1+(u[0]*o+v[0]*s)*w1,y1+(u[1]*o+v[1]*s)*w1,z1+(u[2]*o+v[2]*s)*w1))}
  for(let i=0;i<k;i++){const j=(i+1)%k;quad(A[i],A[j],B[j],B[i],c)}if(cap)for(let i=1;i<k-1;i++){tri(B[0],B[i],B[i+1],c);tri(A[0],A[i+1],A[i],c)}})
 // a convex outline in x and y (anticlockwise seen from +z), d thick about z
 const ext=(pg,d,c,x=0,y=0,z=0,ry=0,c2)=>part(()=>{const s=sin(ry),k=cos(ry),p=(u,v,e)=>X(x+u*k+v*s,y+e,z-u*s+v*k),F=pg.map(([a,b])=>p(a,d/2,b)),B=pg.map(([a,b])=>p(a,-d/2,b)),m=pg.length;for(let i=1;i<m-1;i++){tri(F[0],F[i],F[i+1],c);tri(B[0],B[i+1],B[i],c)}for(let i=0;i<m;i++){const j=(i+1)%m;quad(F[i],B[i],B[j],F[j],c2||c)}})
 // a convex outline in x and z (either way round), h thick, standing on y
 const plate=(pg,h,c,x=0,y=0,z=0,o)=>part(()=>{let a=0;for(let i=0;i<pg.length;i++){const p=pg[i],e=pg[(i+1)%pg.length];a+=p[0]*e[1]-e[0]*p[1]}const g=a<0?pg:[...pg].reverse(),s=o?.s??1,U=g.map(([u,v])=>X(x+u*s,y+h,z+v*s)),L=g.map(([u,v])=>X(x+u,y,z+v)),m=g.length;for(let i=1;i<m-1;i++){tri(U[0],U[i],U[i+1],o?.top||c);if(o?.under)tri(L[0],L[i+1],L[i],c)}for(let i=0;i<m;i++){const j=(i+1)%m;quad(L[i],L[j],U[j],U[i],c)}})
 // a wall with an arched way through it: wh high, t thick, opening hw wide springing at hh. fill: colour of a back panel
 const archw=(w,h,t,hw,hh,c,x=0,y=0,z=0,ry=0,fill,sy=1,k=5)=>part(()=>at(x,y,z,ry,()=>{const a=w/2,b=hw/2,f=t/2,A=[[b,0],[b,hh]];for(let i=1;i<k;i++){const e=i/k*PI;A.push([b*cos(e),hh+b*sy*sin(e)])}A.push([-b,hh],[-b,0])
  for(const s of [1,-1]){if(s<0&&fill)continue;const p=(u,v)=>X(u*s,v,f*s);quad(p(b,0),p(a,0),p(a,h),p(b,h),c);quad(p(-a,0),p(-b,0),p(-b,h),p(-a,h),c);for(let i=1;i<A.length-2;i++){const [u,v]=A[i],[u1,v1]=A[i+1];quad(p(u,v),p(u,h),p(u1,h),p(u1,v1),c)}}
  for(let i=0;i<A.length-1;i++){const [u,v]=A[i],[u1,v1]=A[i+1];quad(X(u,v,-f),X(u,v,f),X(u1,v1,f),X(u1,v1,-f),K.DEEP)}
  quad(X(a,0,f),X(a,0,-f),X(a,h,-f),X(a,h,f),c);quad(X(-a,0,-f),X(-a,0,f),X(-a,h,f),X(-a,h,-f),c);quad(X(-a,h,f),X(a,h,f),X(a,h,-f),X(-a,h,-f),c)
  if(fill){const p=(u,v)=>X(u,v,-f*.5);for(let i=1;i<A.length-1;i++)tri(p(...A[0]),p(...A[i]),p(...A[i+1]),fill)}}))
 // a lump of stone or scrap: a box with its corners pulled about
 const lump=(w,h,d,c,x,y,z,ry=r()*3)=>part(()=>{const s=sin(ry),k=cos(ry),j=()=>.72+r()*.4,p=(u,v,e)=>{u*=j()*w/2;v*=j()*d/2;return X(x+u*k+v*s,y+e*j(),z-u*s+v*k)},A=p(-1,1,0),B=p(1,1,0),D=p(1,-1,0),F=p(-1,-1,0),t=.8,A1=p(-t,t,h),B1=p(t,t,h),D1=p(t,-t,h),F1=p(-t,-t,h);quad(A,B,B1,A1,c);quad(B,D,D1,B1,c);quad(D,F,F1,D1,c);quad(F,A,A1,F1,c);quad(A1,B1,D1,F1,c)})
 const around=(k,R,f,a0=0)=>{for(let i=0;i<k;i++){const a=a0+i/k*TAU;f(cos(a)*R,sin(a)*R,-a+PI/2,i,a)}}
 const flatq=(w,h,c,x,y,z)=>part(()=>quad(X(x-w/2,y,z),X(x+w/2,y,z),X(x+w/2,y+h,z),X(x-w/2,y+h,z),c))

 // ===== shared details =====
 // the first palette of a building steps through the lists with its seed, so neighbours on the field (seeds 37 apart) differ
 const theme=()=>{const f=fresh,g=a=>f?a[(SD*(a.length%2?3:1)+a.length)%a.length]:pick(a);fresh=false;const c=g(K.STONES);let c2=pick(K.STONES);const roof=g(K.ROOFS);return{c,c2:c2===c?K.WHITE:c2,trim:pick(K.TRIMS),roof,roof2:pick(K.ROOFS),cloth:g(K.CLOTHS),win:g(['sq','arch','slot','band','shut','sq','arch']),lit:rnd(.25,.6)}}
 // one of n sorts, never the same for two neighbours; m picks a second, independent run
 const sort=(n,m=1)=>floor(SD/(m>1?n:1)+SD*(m-1))%n
 // sand banked against a wall (frame facing +z), l long
 // left out for now: the outline pass draws a hard line round each drift, which reads as a disc under the wall
 const DRIFTS=false
 const drift=(...a)=>DRIFTS&&drift1(...a),drift1=(l,x=0,z=0,ry=0,h=rnd(.35,.8),w=rnd(1.2,2.1))=>fine(()=>at(x,0,z,ry,()=>{const k=max(5,round(l/.9)),a=[],b=[],m=rnd(.3,.7);for(let i=0;i<=k;i++){const u=i/k,f=sin(PI*(u<m?u/m/2:.5+(u-m)/(1-m)/2));a.push(X(-l/2+l*u,-.05+h*f*(.9+r()*.2),-.1));b.push(X(-l/2+l*u,-.05,w*(.12+.88*sqrt(f))*(.92+r()*.16)))}const e=(p,q0,t)=>{room4(3);for(const v of [p,q0,t])vert(v,0,.96,.2,K.SAND)};for(let i=0;i<k;i++){e(b[i],b[i+1],a[i+1]);e(b[i],a[i+1],a[i])}}))
 // the glass of a window (part of the wall) and its stone surround (a small part)
 const glass=(st,x,y,w,h,on)=>{const c=on?LIT:K.INK,z=.07;if(st==='arch'){flatq(w,h*.68,c,x,y,z);part(()=>{const b=w/2,y1=y+h*.68,p=[[b,0],[b*.7,.62*h*.32+.1],[0,h*.32+.1],[-b*.7,.62*h*.32+.1],[-b,0]].map(([u,v])=>X(x+u,y1+v,z));for(let i=1;i<4;i++)tri(p[0],p[i],p[i+1],c)})}else flatq(w,h,c,x,y,z)}
 const frame=(st,x,y,w,h,t,cl)=>{const S=40
  if(st==='arch'){const b=w/2+.12,y1=y+h*.68;for(const s of [-1,1]){box(.2,h*.68,.3,t,x+s*b,y,.1,0,S);rod(x+s*b,y1,.1,x,y1+h*.32+.25,.1,.13,t,4)}box(w+.6,.18,.42,t,x,y-.18,.15,0,S)}
  else if(st==='slot'){for(const s of [-1,1])box(.18,h+.5,.36,t,x+s*(w/2+.09),y-.2,.12,0,S);box(w+.5,.16,.3,t,x,y+h,.12,0,S)}
  else if(st==='band'){box(w+.3,.2,.42,t,x,y+h,.14,0,S);box(w+.3,.18,.3,t,x,y-.18,.1,0,S);for(const s of [-1,1])box(.12,h,.2,t,x+s*w/6,y,.06,0,S)}
  else{box(w+.55,.22,.44,t,x,y+h,.15,0,S);box(w+.4,.16,.36,t,x,y-.16,.12,0,S);if(st==='shut')for(const s of [-1,1])box(w*.48,h,.12,cl,x+s*w*.78,y,.1,0,S);else box(.1,h,.14,t,x,y,.05,0,S)}}
 const WINS={sq:[1.05,1.35],arch:[1,2],slot:[.5,2.1],band:[2.3,.95],shut:[.9,1.4]}
 // a doorway: portal, leaf, lamp, step, and sometimes a hood
 const door=(x,t,o={})=>{const w=o.w||2.1,h=o.h||3.2;solid(()=>{flatq(w,h,K.INK,x,0,.07);for(const s of [-1,1])box(.42,h+.3,.55,t,x+s*(w/2+.2),0,.18,0,40);box(w+1.1,.45,.7,t,x,h,.24,0,40)})
  fine(()=>{box(w*.42,h*.86,.16,o.leaf||K.TEAL,x-w*.24,0,.1,0,40);box(w*.6,.24,.2,LIT,x,h+.12,.62,0,40);box(w+1.3,.3,1.1,K.OFF,x,-.05,.6,0,40)});if(chance(.5))tilt(x,h+.75,.2,.28,0,0,()=>box(w+1.5,.16,1.5,o.leaf||t,0,0,.7))}
 // one storey of wall in panels. o: c, t (trim), win, lit, y (sill), door (panel number), th
 const facade=(w,h,o)=>{const k=max(1,round(w/(o.pw||3.3))),pw=w/k,[ww,wh]=WINS[o.win]||[1,1],sy=o.y??1.35,jh=min(wh,h-sy-.6);for(let i=0;i<k;i++){const x=-w/2+pw*(i+.5),dr=o.door===i,has=!dr&&o.win&&pw>ww+.4&&chance(o.dens??.86),on=chance(o.lit??.4)
   const c=chance(.07)?pick([K.OFF,K.RUST,o.c2||o.c]):o.c;solid(()=>{box(pw,h,.45,c,x,0,-.225,0,o.sk??32);if(has)glass(o.win,x,sy,ww,jh,on)});fine(()=>{if(has)frame(o.win,x,sy,ww,jh,o.t,o.cl||K.TEAL);if(!dr&&h>2.2)box(pw+.02,.55,.2,o.c2||o.t,x,0,.06,0,43);if(i&&o.pil!==0&&h>2.2)box(.34,h-.1,.2,o.t,x-pw/2,0,.07,0,56)});if(dr)door(x,o.t,{leaf:o.cl,w:min(2.1,pw-1)})}}
 // four walls round a w by d floor, h high, standing on y. o.skip: sides buried in something else (0 +z, 1 +x, 2 -z, 3 -x); o.doors: sides with a door
 const walls=(w,h,d,o,x=0,y=0,z=0,ry=0)=>at(x,y,z,ry,()=>{for(let k=0;k<4;k++){if(o.skip?.includes(k))continue;const l=k%2?d-.9:w,a=k*PI/2,e=k%2?w/2:d/2,np=max(1,round(l/(o.pw||3.3)));at(sin(a)*e,0,cos(a)*e,a,()=>facade(l,h,{...o,door:o.doors?.includes(k)?(np>2?ri(0,np-1):0):-1}))}
  if(o.band!==0)for(let k=0;k<4;k++){if(o.skip?.includes(k))continue;const a=k*PI/2,l=k%2?d:w+.36,e=(k%2?w:d)/2;box(l,.3,.36,o.t,sin(a)*(e+.02),h-.3,cos(a)*(e+.02),a,32)}})
 // a flat roof in slabs, with its edge. st: plain, cren (teeth), rail, low, broken
 const deck=(w,d,y,c,x=0,z=0)=>{const a=max(1,round(w/3.6)),b=max(1,round(d/3.6));for(let i=0;i<a;i++)for(let j=0;j<b;j++)box(w/a-.05,.3,d/b-.05,c,x-w/2+w/a*(i+.5),y-.12+r()*.05,z-d/2+d/b*(j+.5),0,32)}
 const edge=(w,d,y,c,t,st='plain',x=0,z=0)=>at(x,y,z,0,()=>{for(let k=0;k<4;k++){const a=k*PI/2,l=k%2?d-.8:w,e=(k%2?w:d)/2-.2;at(sin(a)*e,0,cos(a)*e,a,()=>{
   if(st==='rail'){fine(()=>{const m=max(2,round(l/2.2));for(let i=0;i<=m;i++)box(.1,1,.1,K.DARK,-l/2+l*i/m,0,0,0,56);for(const u of [.5,.95])box(l,.09,.09,K.DARK,0,u,0,0,35)});box(l,.25,.4,t,0,0,0)}
   else if(st==='low')box(l,.45,.45,t,0,0,0)
   else{const m=max(1,round(l/4.5));for(let i=0;i<m;i++){const x=-l/2+l/m*(i+.5);if(st==='broken'&&chance(.3)){box(l/m*.5,.4,.4,c,x-l/m*.2,0,0);continue}solid(()=>{box(l/m,.85,.4,c,x,0,0);box(l/m,.16,.56,t,x,.85,0,0,35)})}if(st==='cren')fine(()=>{const g=max(2,round(l/1.5));for(let i=0;i<g;i++)box(.75,.5,.42,t,-l/2+l*(i+.5)/g,1,0)})}})}})
 // a pitched roof, ridge along x, in strips; two gable ends
 const gable=(w,d,y,h,c,t,x=0,z=0,ry=0,o={})=>at(x,y,z,ry,()=>{const k=max(2,round(w/2.6)),a=Math.atan2(h,d/2),L=hypot(h,d/2)+.45;for(const s of [1,-1])for(let i=0;i<k;i++){const u=-w/2+w/k*(i+.5),gl=o.glass&&chance(o.glass),cc=chance(.08)?K.RUST:c;if(o.gaps&&chance(o.gaps))continue;tilt(u,h,0,0,s>0?0:PI,0,()=>tilt(0,0,0,a,0,0,()=>solid(()=>{if(gl)box(w/k-.03,.24,L,cc,0,0,L/2,0,40);else for(let e=0;e<3;e++)tilt(0,.02+e*.02,L*e/3,-.05,0,0,()=>box(w/k-.03,.24,L/3+.12,e===1?cc.map(v=>v*.93):cc,0,0,L/6,0,40));if(gl)box(w/k*.6,.1,L*.5,K.PALE,0,.24,L*.5);else box(.16,.12,L,t,w/k/2-.1,.24,L/2,0,40)})))}
  for(const s of [1,-1])ext(s>0?[[-d/2,0],[d/2,0],[0,h]]:[[-d/2,0],[d/2,0],[0,h]],.4,o.wall||t,s*(w/2-.25),0,0,PI/2);box(w+.3,.22,.5,t,0,h+.1,0)})
 // a round shell in curved plates. o: k sides, ribs, plates per slice, patch (share of odd plates), glass (share), open (missing), sy, trim
 const shell=(R,y,c,o={},x=0,z=0)=>{const k=o.k||12,g=o.g||2,m=o.m||5,sy=o.sy??1,sl=k/g;for(let i=0;i<sl;i++)for(let b=0;b<2;b++){if(o.open&&chance(o.open))continue;const e0=b?.72:0,e1=b?PI/2:.72,p=arc(R,sy,b?max(2,m-2):2,e0,e1),pc=chance(o.patch||0)?pick([K.RUST,K.OFF,K.METAL,o.c2||K.ORANGE]):chance(o.glass||0)?K.PALE:c;solid(()=>lathe(p,g,pc,x,y,z,{a0:i/sl*TAU,len:TAU/sl,cap:false,back:o.back}))}
  if(R>2.4&&o.ribs!==0){const e=.72,q=R*cos(e)*1.012;for(let i=0;i<sl;i+=2)fine(()=>{for(let j=0;j<2*g;j++){const a=(i+j/g)/sl*TAU,b=(i+(j+1)/g)/sl*TAU;rod(x+cos(a)*q,y+R*sy*sin(e)*1.012,z+sin(a)*q,x+cos(b)*q,y+R*sy*sin(e)*1.012,z+sin(b)*q,.09,o.trim||K.OFF,3)}})
   for(let i=0;i<sl;i++)if(chance(.55)){const a=(i+.5)/sl*TAU,e0=pick([.36,1.02]),q=R*cos(e0)*.985;fine(()=>at(x+cos(a)*q,y+R*sy*sin(e0)*.985,z+sin(a)*q,PI/2-a,()=>tilt(0,0,0,PI/2-Math.atan2(sin(e0)*1,cos(e0)*sy)*1,0,0,()=>{const w=rnd(.6,1.1);box(w,.16,w*.8,pick([K.METAL,o.trim||K.OFF,c]),0,0,0);if(chance(.4))box(w*.6,.1,w*.4,K.INK,0,.16,0)})))}}
  if(o.ribs!==0)for(let i=0;i<sl;i++){const a=i/sl*TAU;fine(()=>{for(let b=0;b<4;b++){const e=b*.37,f=(b+1)*.37;rod(x+cos(a)*R*cos(e)*1.01,y+R*sy*sin(e)*1.01,z+sin(a)*R*cos(e)*1.01,x+cos(a)*R*cos(f)*1.01,y+R*sy*sin(f)*1.01,z+sin(a)*R*cos(f)*1.01,o.rw||.13,o.trim||K.OFF,3)}})}}
 // half a barrel along x in rings, with ribs between. o: k facets, seg length, sy, ribs, patch, glass, open, back
 const barrel=(R,L,y,c,o={},x=0,z=0,ry=0)=>at(x,y,z,ry,()=>{const k=o.k||8,sg=max(1,round(L/(o.seg||3))),l=L/sg,sy=o.sy??1,p=j=>{const a=j/k*PI;return[cos(a)*R,sin(a)*R*sy]}
  for(let i=0;i<sg;i++){const x0=-L/2+l*i,two=k>=6?[[0,k/2|0],[k/2|0,k]]:[[0,k]];for(const [j0,j1] of two){if(o.open&&chance(o.open))continue;const pc=chance(o.patch||0)?pick([K.RUST,K.METAL,K.OFF,c]):c,gl=chance(o.glass||0);solid(()=>{for(let j=j0;j<j1;j++){const [z0,y0]=p(j),[z1,y1]=p(j+1),cc=gl&&j===(j0?j0:j1-1)?K.PALE:pc;quad(X(x0,y0,z0),X(x0+l,y0,z0),X(x0+l,y1,z1),X(x0,y1,z1),cc);if(o.back)quad(X(x0,y1,z1),X(x0+l,y1,z1),X(x0+l,y0,z0),X(x0,y0,z0),o.cb||K.DEEP)}})}}
  if(o.ribs!==0)for(let i=0;i<=sg;i++){const rx=-L/2+l*i;part(()=>{for(let j=0;j<k;j++){const [z0,y0]=p(j),[z1,y1]=p(j+1),g=1.045,w=o.rw||.2;quad(X(rx-w,y0*g,z0*g),X(rx+w,y0*g,z0*g),X(rx+w,y1*g,z1*g),X(rx-w,y1*g,z1*g),o.trim||K.TRIM);if(!o.thin){quad(X(rx+w,y0*g,z0*g),X(rx+w,y0*.97,z0*.97),X(rx+w,y1*.97,z1*.97),X(rx+w,y1*g,z1*g),o.trim||K.TRIM);quad(X(rx-w,y0*.97,z0*.97),X(rx-w,y0*g,z0*g),X(rx-w,y1*g,z1*g),X(rx-w,y1*.97,z1*.97),o.trim||K.TRIM)}}},o.ribsm??(i%2?1:0))}
  if(o.ends!==0)for(const s of [1,-1]){if(o.endskip===s)continue;const pg=[];for(let j=0;j<=k;j++)pg.push(p(j));ext(pg,.35,o.end||c,s*(L/2-.2),0,0,PI/2)}})
 // --- things that stand on roofs and in yards
 const dish=(x,y,z,R,ry,el=.9,c=K.WHITE)=>{fine(()=>{cyl(.13,.24,R*.7,K.STEEL,x,y,z,5);tilt(x,y+R*.75,z,0,ry,0,()=>tilt(0,0,0,el,0,0,()=>{rod(0,.1,0,0,R*.95,0,.05,K.DARK,3);box(.22,.2,.22,K.RED,0,R*.9,0)}))});part(()=>tilt(x,y+R*.75,z,0,ry,0,()=>tilt(0,0,0,el,0,0,()=>lathe([[.12*R,0],[.6*R,.1*R],[R,.36*R]],10,K.METAL,0,0,0,{cap:false,back:1,cb:c}))),R>.9?0:1)}
 const aerial=(x,y,z,h)=>fine(()=>{rod(x,y,z,x,y+h,z,.07,K.DARK,3);box(.24,.24,.24,K.RED,x,y+h,z);for(const u of [.6,.8])rod(x-.5,y+h*u,z,x+.5,y+h*u,z,.04,K.DARK,3)})
 const tank=(x,y,z,R,h,c=pick(K.PAINTS))=>part(()=>{for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])box(.14,.9,.14,K.DARK,x+a*R*.6,y,z+b*R*.6,0,48);lathe([[R,.8],[R,.8+h],[R*.2,1.1+h]],8,c,x,y,z);cyl(R*1.05,R*1.05,.14,K.DARK,x,y+.8+h*.5,z,8)})
 const ac=(x,y,z,ry=0)=>part(()=>at(x,y,z,ry,()=>{box(1.9,1.1,1.4,K.METAL,0,.15,0);cyl(.5,.5,.12,K.INK,-.35,1.25,0,7);box(.5,.12,1,K.DARK,.6,1.25,0);box(2.1,.2,.2,K.DARK,0,0,.5);box(2.1,.2,.2,K.DARK,0,0,-.5)}),0)
 const skylight=(x,y,z,w,d,on)=>part(()=>{box(w,.45,d,K.OFF,x,y,z);box(w-.35,.3,d-.35,on?LIT:K.PALE,x,y+.42,z,0,32,{tx:.8,tz:.6});box(.12,.42,d,K.OFF,x,y+.36,z)},0)
 const duct=(x,y,z,l,ry)=>part(()=>at(x,y,z,ry,()=>{box(l,.6,.7,K.METAL,0,.3,0,0,0);box(.8,.95,.8,K.METAL,l/2,0,0);for(let i=0;i<3;i++)box(.14,.72,.84,K.STEEL,-l/2+l*(i+.5)/3.4,.24,0,0,32)}),l>2.6?0:1)
 const vent=(x,y,z,h=rnd(.8,1.8))=>part(()=>{cyl(.22,.22,h,K.STEEL,x,y,z,6,{cap:false});lathe([[.5,0],[.08,.4]],6,K.METAL,x,y+h-.05,z)},1)
 const hut=(x,y,z,c,t,w=2.6,d=2.4,h=2.7)=>{solid(()=>{box(w,h,d,c,x,y,z);flatq(1,1.9,K.INK,x,y,z+d/2+.06)});box(w+.4,.25,d+.4,t,x,y+h,z,0,32)}
 const panels=(x,y,z,ry,k=2)=>part(()=>at(x,y,z,ry,()=>{for(let i=0;i<k;i++){const u=(i-(k-1)/2)*1.7;tilt(u,.75,0,.5,0,0,()=>{box(1.55,.12,2,i%2?K.BLUE:K.NAVY,0,0,0);box(.06,.05,2,K.OFF,0,.12,0,0,47)});box(.1,.8,.1,K.STEEL,u,0,-.4,0,48)}}),0)
 const crates=(x,y,z,k=3)=>part(()=>{for(let i=0;i<k;i++){const s=rnd(.7,1.3);box(s,s*.85,s*rnd(.8,1.3),pick([K.OFF,K.RUST,K.TEAL,K.YELLOW,K.STEEL]),x+rnd(-1,1),y+(i>2?.8:0),z+rnd(-.8,.8),r()*3)}},1)
 const planter=(x,y,z,l)=>part(()=>{box(l,.5,.9,K.TRIM,x,y,z);for(let i=0;i<l/.8;i++)lump(.8,rnd(.5,1),.8,chance(.6)?K.LEAF:K.GREEN,x-l/2+.4+i*.8,y+.4,z)},1)
 const washing=(x,y,z,l,ry)=>fine(()=>at(x,y,z,ry,()=>{for(const s of [-1,1])box(.1,2.1,.1,K.DARK,s*l/2,0,0);box(l,.04,.04,K.DARK,0,2,0);for(let u=-l/2+.6;u<l/2-.4;u+=.95)box(.7,rnd(.7,1.2),.07,pick(K.CLOTHS),u,.85,0,0,48)}))
 const barrels=(x,y,z,k=3)=>part(()=>{for(let i=0;i<k;i++)cyl(.45,.45,1.15,pick([K.ORANGE,K.TEAL,K.RUST,K.STEEL]),x+(i%2)*.98,y,z+(i>>1)*.98-.3+r()*.15,7)},1)
 const shade=(x,y,z,w,d,c,ry=0,h=2.3)=>{fine(()=>at(x,y,z,ry,()=>{for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])box(.12,h+(b>0?0:.5),.12,K.DARK,a*(w/2-.15),0,b*(d/2-.15),0,48)}));at(x,y+h,z,ry,()=>solid(()=>{const k=max(3,round(w/1.1));tilt(0,.25,0,Math.atan2(.5,d),0,0,()=>{for(let i=0;i<k;i++)box(w/k,.1,d,i%2?K.OFF:c,-w/2+w/k*(i+.5),-.12*sin((i+.5)/k*PI),0,0,0)})}))}
 // a cloth awning on a wall (frame facing +z)
 const awning=(w,x,y,c,d=1.7)=>solid(()=>tilt(x,y,.05,.42,0,0,()=>{const k=max(3,round(w/.9));for(let i=0;i<k;i++)box(w/k,.09,d,i%2?K.OFF:c,-w/2+w/k*(i+.5),0,d/2,0,0)}))
 // a sign with marks that are no alphabet
 const sign=(x,y,z,w,h,c)=>part(()=>{box(w,h,.25,K.INK,x,y,z,0,32);box(w-.25,h-.25,.12,c,x,y+.12,z+.14,0,40);let u=x-w/2+.55;while(u<x+w/2-.4){const k=ri(0,3),m=chance(.3)?LIT:K.WHITE;if(k===0)box(.16,h*.5,.1,m,u,y+h*.25,z+.22,0,40);else if(k===1){box(.5,.16,.1,m,u,y+h*.62,z+.22,0,40);box(.16,h*.3,.1,m,u,y+h*.25,z+.22,0,40)}else if(k===2)box(.42,.42,.1,m,u,y+h*.36,z+.22,0,40);else{box(.5,.14,.1,m,u,y+h*.3,z+.22,0,40);box(.5,.14,.1,m,u,y+h*.58,z+.22,0,40)}u+=.8}},w>2.4?0:1)
 const banner=(x,y,h,c,w=1.1)=>part(()=>{box(w+.4,.12,.3,K.DARK,x,y,.25,0,0);ext([[-w/2,-h],[0,-h-.45],[w/2,-h],[w/2,0],[-w/2,0]],.09,c,x,y,.3);box(w*.5,w*.5,.06,K.WHITE,x,y-h*.45,.37,0,40);box(w,.14,.06,K.WHITE,x,y-h*.8,.37,0,40)},h>3?0:1)
 const stairs=(k,w,c,x=0,y=0,z=0,ry=0,rise=.42,run=.62)=>part(()=>at(x,y,z,ry,()=>{for(let i=0;i<k;i++)box(w,(k-i)*rise,run,c,0,0,i*run+run/2,0,i===k-1?40:40)}),k*w>9?0:1)
 // an outside stair climbing along a wall (frame facing +z) from u going +x, up to h
 const flight=(x,h,c,dir=1,w=1.3)=>{const k=round(h/.55),run=.62;solid(()=>{for(let i=0;i<k;i++)box(run,.55*(i+1)-max(0,.55*(i-2)),w,c,x+dir*i*run,max(0,.55*(i-2)),w/2,0,40)});fine(()=>{rod(x,1.1,w,x+dir*k*run,h+1,w,.06,K.DARK,3);for(let i=0;i<k;i+=3)box(.08,1,.08,K.DARK,x+dir*i*run,.55*(i+1),w,0,48)})}
 const ladder=(x,z,h,ry,y=0)=>fine(()=>at(x,y,z,ry,()=>{for(const l of [-.32,.32])box(.09,h,.09,K.STEEL,l,0,.15,0,48);for(let e=.6;e<h;e+=.9)box(.62,.08,.08,K.STEEL,0,e,.15,0,43)}))
 const buttress=(x,h,c,t,w=.7)=>part(()=>{box(w,h,.8,c,x,0,.4,0,40,{tz:.35,oz:-.26});box(w+.2,.2,.7,t,x,h,.1,0,40)},h*w>2.6&&h>3?0:1)
 const balcony=(x,y,w,c,t)=>part(()=>{box(w,.24,1.3,t,x,y,.65,0,8);box(w,.8,.14,c,x,y+.24,1.2);for(const s of [-1,1])box(.14,.8,1.1,c,x+s*(w/2-.07),y+.24,.6,0,40);for(const s of [-1,1])box(.25,.7,.8,t,x+s*w*.3,y-.7,.4,0,40)},0)
 const pipe=(x,h,c=K.METAL)=>fine(()=>{rod(x,0,.25,x,h,.25,.16,c,5);for(let y=1;y<h;y+=2.2)box(.5,.14,.4,K.DARK,x,y,.2,0,40)})
 const lampw=(x,y)=>fine(()=>{rod(x,y,0,x,y+.3,.8,.05,K.DARK,3);box(.4,.16,.4,LIT,x,y+.12,.85,0,0)})
 // plant for a shed roof, five sorts
 const gear=(x,y,z)=>{const s=ri(0,5);if(s===0)ac(x,y,z,pick([0,PI/2]));else if(s===1)skylight(x,y,z,rnd(2,3),1.6,chance(.3));else if(s===2)duct(x,y,z,rnd(2.7,3.6),pick([0,PI/2]));else if(s===3)part(()=>{for(let i=0;i<3;i++){cyl(.3,.3,.7,K.STEEL,x-1+i,y,z,6,{cap:false});lathe([[.55,0],[.5,.3],[.1,.5]],6,K.METAL,x-1+i,y+.7,z)}},0);else if(s===4)part(()=>{box(1.4,.5,1.4,K.STEEL,x,y,z);cyl(.85,.65,.9,K.OFF,x,y+.5,z,8);cyl(.7,.7,.1,K.INK,x,y+1.36,z,8)},0);else tank(x,y,z,.7,1.2)}
 // clutter for a w by d flat roof at height y: things of different sorts, each in its own cell, none twice in a row
 const clutter=(w,d,y,k,t,x=0,z=0)=>{const a=max(1,floor(w/2.9)),b=max(1,floor(d/2.9)),cells=[];for(let i=0;i<a;i++)for(let j=0;j<b;j++)cells.push([x-w/2+w/a*(i+.5),z-d/2+d/b*(j+.5)]);let last=-1;const th=t||theme();k=round(k*1.4)
  for(let i=0;i<k&&cells.length;i++){const [u,v]=cells.splice(floor(r()*cells.length),1)[0],X0=u+rnd(-.3,.3),Z=v+rnd(-.3,.3);let s=ri(0,14);if(s===last)s=(s+5)%15;last=s
   if(s===0)ac(X0,y,Z,pick([0,PI/2]));else if(s===1)tank(X0,y,Z,rnd(.7,1),rnd(1,1.7));else if(s===2)skylight(X0,y,Z,rnd(1.7,2.4),rnd(1.3,1.9),chance(.4));else if(s===3)duct(X0,y,Z,rnd(1.8,2.6),pick([0,PI/2]));else if(s===4)panels(X0,y,Z,rnd(-.3,.3)+pick([0,PI]),1+(w>4));else if(s===5)dish(X0,y,Z,rnd(.7,1.15),r()*6,rnd(.5,1.1));else if(s===6)hut(X0,y,Z,th.c,th.trim,2.1,2,2.5);else if(s===7){vent(X0-.5,y,Z);vent(X0+.4,y,Z+.4)}else if(s===8)crates(X0,y,Z,ri(2,4));else if(s===9)planter(X0,y,Z,rnd(1.6,2.4));else if(s===10)washing(X0,y,Z,2.6,r()*3);else if(s===11)barrels(X0-.4,y,Z,ri(2,4));else if(s===12)shade(X0,y,Z,2.5,2.2,th.cloth,pick([0,PI/2,PI]));else if(s===13)aerial(X0,y,Z,rnd(2,3.6));else part(()=>{cyl(.8,.9,.5,K.OFF,X0,y,Z,8);lathe(arc(.8,.7,2),8,K.PALE,X0,y+.5,Z,{cap:false})},0)}}
 const lumps=(k,R,cs,x=0,z=0,y=-.1,s0=.35,s1=1.1)=>{for(let i=0;i<k;i++){const a=r()*TAU,d=sqrt(r())*R,s=rnd(s0,s1);lump(s*rnd(.8,1.5),s,s,pick(cs),x+cos(a)*d,y,z+sin(a)*d)}}
 return {r,pick,rnd,ri,chance,seed(s){SD=abs(s|0);fresh=true;q=(Math.imul(s|0,0x9E3779B1)^0x5bd1e995)|0;n=0;parts=[];M=[1,0,0,0,0,1,0,0,0,0,1,0];open=false;charred=0;r();r()},char(v){charred=v},
  // what has been drawn so far, as plain arrays (views; copy before drawing more)
  raw:()=>({P:P.slice(0,n*3),N:N.slice(0,n*3),C:C.slice(0,n*3),parts}),reset(){n=0;parts=[]},
  // turn what has been drawn left for right (sx = -1) or front to back (sz = -1), moved by dx
  mirror(sx,sz,dx=0){for(let i=0;i<n;i++){P[i*3]=P[i*3]*sx+dx;P[i*3+2]*=sz;N[i*3]*=sx;N[i*3+2]*=sz}if(sx*sz<0)for(let i=0;i<n*3;i+=9)for(const A of [P,N,C])for(let j=0;j<3;j++){const v=A[i+3+j];A[i+3+j]=A[i+6+j];A[i+6+j]=v}},
  // write one triangle that is already in place (used for ruins)
  put(p,nn,c,k){room4(3);for(let i=0;i<3;i++){const o=n*3;for(let j=0;j<3;j++){P[o+j]=p[i][j];N[o+j]=nn[i][j];C[o+j]=c[i][j]*(c[i][0]>.99||c[i][2]>.99?1:k)}n++}},
  take(){const g=new T.BufferGeometry(),a=(k,A)=>g.setAttribute(k,new T.BufferAttribute(A.slice(0,n*3),3));a('position',P);a('normal',N);a('color',C);g.userData={pieces:parts};parts=[];n=0;return g},
  tri,quad,X,part,solid,fine,tilt,at,box,lathe,cyl,prism,arc,ball,rod,ext,plate,archw,lump,around,flatq,theme,drift,glass,frame,door,facade,walls,deck,edge,gable,shell,barrel,dish,aerial,tank,ac,skylight,duct,vent,hut,panels,crates,planter,washing,barrels,shade,awning,sign,banner,stairs,flight,ladder,buttress,balcony,pipe,lampw,clutter,gear,sort,lumps}
}
