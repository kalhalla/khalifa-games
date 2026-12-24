// Draws the Mars Fleet. The 48 models arrive packed (tools/fleet-pack.mjs). The first time a type is needed it is unpacked, dressed
// (hatches, stowage, lamps, numbers, dust: added here in code so Khal's shapes stay as he made them) and simplified for distance.
// The whole field is ONE draw call, and one more for shadows. Every type's triangles lie in one texture in blocks of 64; an instance is
// a block of one vehicle, and the vertex shader reads its corner from the texture and the matrix of its part from a second one.
import * as T from 'three'
const {sin,cos,min,max,floor,abs,sqrt,hypot,ceil,PI}=Math
const ACCENT=new Set([6,9,10,11,12,13,14,15]),CREAM=new Set([2,5])
const PAINT=[{accent:[.05,.5,.43],cream:null},{accent:[.72,.055,.03],cream:.74}]
// what a triangle is painted with: its own colour, the team's, cream (dirtier on the red side), a lit lamp, or 8 + a bar of a number
const PLAIN=0,TEAM=1,CRM=2,LIT=3,DIGIT=8
const TAN=[.4,.27,.13],CANVAS=[.23,.2,.12],STEEL=[.17,.17,.18],BLACK=[.012,.012,.018],LAMP=[1,.72,.3],GLASS=[.25,.9,1],WHITE=[.82,.76,.62],RUBBER=[.03,.03,.035],DUST=[.56,.3,.15]
// the seven bars of a figure: [x, y, wide, high] in a 1 x 2 box, and which are lit for 0 to 9
const BARS=[[0,.92,1,.24],[.4,.47,.24,.8],[.4,-.47,.24,.8],[0,-.92,1,.24],[-.4,-.47,.24,.8],[-.4,.47,.24,.8],[0,0,.8,.24]],LITBARS=[63,6,91,79,102,109,125,7,127,111]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a)||1;return [a[0]/l,a[1]/l,a[2]/l]},along=(p,d,k)=>[p[0]+d[0]*k,p[1]+d[1]*k,p[2]+d[2]*k],smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
// a round bar with half its sides: every other corner of each end ring slides on to its neighbour. null if it isn't one
function halve(P,F){
 const cnt=P.map(()=>0);for(const f of F)for(const q of f)cnt[q]++;const hub=cnt.map((c,q)=>c===F.length/4?q:-1).filter(q=>q>=0);if(hub.length!==2)return null
 const to=P.map((_,q)=>q),near=(a,b)=>hypot(...sub(P[a],P[b]))
 const rings=hub.map(h=>{const nx=new Map();for(const f of F){const j=f.indexOf(h);if(j>=0)nx.set(f[(j+1)%3],f[(j+2)%3])}const R=[];let q=[...nx.keys()][0];while(q!=null&&!R.includes(q)){R.push(q);q=nx.get(q)}return R}),n=rings[0].length
 if(n<8||n%2||rings[1].length!==n)return null
 // the second ring runs the other way round: start it opposite the first
 const joined=(a,b)=>F.filter(f=>f.includes(a)&&f.includes(b)).length;let s=0,b=1e9;rings[1].forEach((q,j)=>{const d=near(q,rings[0][0]);if(joined(q,rings[0][0])&&d<b){b=d;s=j}})
 for(let j=1;j<n;j+=2){to[rings[0][j]]=rings[0][j-1];to[rings[1][(s-j+n*2)%n]]=rings[1][(s-j+1+n*2)%n]}
 return F.map(f=>f.map(q=>to[q])).filter(f=>f[0]!==f[1]&&f[1]!==f[2]&&f[0]!==f[2])}
// collapse the cheapest edges of a small closed solid until about `want` triangles are left; corners stay on corners, so it keeps its shape
function simplify(P,F,want){
 F=F.map(f=>f.slice());const Q=P.map(()=>new Float64Array(10))
 for(const f of F){const n=cross(sub(P[f[1]],P[f[0]]),sub(P[f[2]],P[f[0]])),A=len(n);if(A<1e-12)continue;const [a,b,c]=n.map(v=>v/A),d=-dot([a,b,c],P[f[0]]),q=[a*a,a*b,a*c,a*d,b*b,b*c,b*d,c*c,c*d,d*d];for(const i of f)for(let k=0;k<10;k++)Q[i][k]+=q[k]*A}
 const err=(q,p)=>{const [x,y,z]=p;return q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9]}
 while(F.length>want){let best=1e9,bi=-1,bj=-1;const s=new Float64Array(10)
  for(const f of F)for(let e=0;e<3;e++){const i=f[e],j=f[(e+1)%3];for(let k=0;k<10;k++)s[k]=Q[i][k]+Q[j][k];const L=len(sub(P[i],P[j]))*1e-5;let c=err(s,P[j])+L;if(c<best){best=c;bi=i;bj=j}c=err(s,P[i])+L;if(c<best){best=c;bi=j;bj=i}}
  if(bi<0)break;for(let k=0;k<10;k++)Q[bj][k]+=Q[bi][k];F=F.map(f=>f.map(i=>i===bi?bj:i)).filter(f=>f[0]!==f[1]&&f[1]!==f[2]&&f[0]!==f[2])}
 return F}
export function openFleet(pack,buffer){
 const anim=new Map(),models=new Map(),cache=new Map()
 const qa=new T.Quaternion(),qb=new T.Quaternion(),pa=new T.Vector3(),pb=new T.Vector3(),sc=new T.Vector3(),qy=new T.Quaternion(),Y=new T.Vector3(0,1,0)
 // one part's place in the vehicle's own space. clip 0 rest, 1 Move, 2 Action; ph 0-1 through the clip; yaw turns the turret or torso
 const part=(i,k,clip,ph,yaw,out)=>{
  const U=pack.units[i],n=U.parts.length;let A=anim.get(i);if(!A)anim.set(i,A=new Int16Array(buffer,U.mv,(1+pack.NM+pack.NA)*n*7))
  const N=clip===1?pack.NM:pack.NA,s=clip===1?1:1+pack.NM,f=(((ph%1)+1)%1)*N,f0=clip?s+floor(f)%N:0,f1=clip?s+(floor(f)+1)%N:0,t=clip?f-floor(f):0,o=(f0*n+k)*7,w=(f1*n+k)*7
  qa.set(A[o],A[o+1],A[o+2],A[o+3]).normalize();pa.set(A[o+4],A[o+5],A[o+6]).multiplyScalar(U.mp)
  if(t>0){qb.set(A[w],A[w+1],A[w+2],A[w+3]).normalize();qa.slerp(qb,t);pb.set(A[w+4],A[w+5],A[w+6]).multiplyScalar(U.mp);pa.lerp(pb,t)}
  if(yaw&&U.under[k]&&U.ap){qy.setFromAxisAngle(Y,yaw);qa.premultiply(qy);const x=pa.x-U.ap[0],z=pa.z-U.ap[2],c=cos(yaw),q=sin(yaw);pa.x=U.ap[0]+x*c+z*q;pa.z=U.ap[2]-x*q+z*c}
  return out.compose(pa,qa,sc.setScalar(U.ps[k]))}
 // a type unpacked: three lists of triangles {k part, p: 9 numbers in the part's space, n, rgb, kind, shade[3], dust[3]}, near to far
 const model=i=>{
  if(models.has(i))return models.get(i)
  const U=pack.units[i],air=/Drones|Aerostats/.test(U.type),pos=new Int16Array(buffer,U.pos,U.nv*3),meta=new Uint8Array(buffer,U.meta,U.nv*2),ix=new Uint16Array(buffer,U.idx,U.ni)
  const rest=U.parts.map((_,k)=>part(i,k,0,0,0,new T.Matrix4())),inv=rest.map(m=>m.clone().invert()),v=new T.Vector3()
  const to=(m,p)=>{v.set(p[0],p[1],p[2]).applyMatrix4(m);return [v.x,v.y,v.z]}
  let sd=i*7919+13;const rnd=()=>((sd=Math.imul(1664525,sd)+1013904223>>>0)/4294967296),pick=a=>a[floor(rnd()*a.length)]
  // the solids the model is made of: weld corners by place, then gather what is joined
  const par=[],find=a=>{while(par[a]!==a)a=par[a]=par[par[a]];return a},seen=new Map()
  for(let a=0;a<U.nv;a++){const key=meta[a*2]+':'+pos[a*3]+','+pos[a*3+1]+','+pos[a*3+2];if(seen.has(key))par[a]=seen.get(key);else{seen.set(key,a);par[a]=a}}
  const weld=par.slice();for(let a=0;a<U.ni;a+=3){const r=find(ix[a]);par[find(ix[a+1])]=r;par[find(ix[a+2])]=r}
  const solids=new Map();for(let a=0;a<U.ni;a+=3){const r=find(ix[a]);if(!solids.has(r))solids.set(r,{k:meta[ix[a]*2],P:[],F:[],C:[],at:new Map()});const S=solids.get(r),f=[];for(let e=0;e<3;e++){const w=weld[ix[a+e]];if(!S.at.has(w)){S.at.set(w,S.P.length);S.P.push(to(rest[S.k],[pos[w*3]*U.q,pos[w*3+1]*U.q,pos[w*3+2]*U.q]))}f.push(S.at.get(w))}S.F.push(f);S.C.push(meta[ix[a]*2+1])}
  const S=[...solids.values()];for(const s of S){s.lo=[0,1,2].map(a=>min(...s.P.map(p=>p[a])));s.hi=[0,1,2].map(a=>max(...s.P.map(p=>p[a])));const d=sub(s.hi,s.lo);s.size=d[0]*d[1]+d[1]*d[2]+d[0]*d[2]}
  // height of the model seen from above, to darken what lies under or beside something taller
  const G=.3,X0=U.lo[0]-1,Z0=U.lo[2]-1,W=ceil((U.hi[0]+1-X0)/G),D=ceil((U.hi[2]+1-Z0)/G),H=new Float32Array(W*D)
  for(const s of S)for(const f of s.F){const a=s.P[f[0]],b=s.P[f[1]],c=s.P[f[2]],bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],cx=c[0]-a[0],cy=c[1]-a[1],cz=c[2]-a[2];if(bz*cx-bx*cz<=1e-4)continue // roofs only
   const n=min(24,1+ceil(max(hypot(bx,bz),hypot(cx,cz))/G*1.5));for(let u=0;u<=n;u++)for(let w=0;w<=n-u;w++){const y=a[1]+(by*u+cy*w)/n,j=floor((a[2]+(bz*u+cz*w)/n-Z0)/G)*W+floor((a[0]+(bx*u+cx*w)/n-X0)/G);if(y>H[j])H[j]=y}}
  const shut=(p,n)=>{let o=0;for(let a=0;a<8;a++){const x=floor((p[0]+n[0]*.2+cos(a*.785)*.45-X0)/G),z=floor((p[2]+n[2]*.2+sin(a*.785)*.45-Z0)/G);if(x>=0&&z>=0&&x<W&&z<D)o+=min(1,max(0,(H[z*W+x]-p[1]-.12)/1.1))}return (1-.5*o/8)*(n[1]<-.5?.72:1)}
  const grime=p=>air?0:.62*(1-smooth(0,1.35,p[1]))
  // --- triangles out. a, b, c in the vehicle's own space
  const base=[],mid=[],far=[],near=[]
  const tri=(out,k,a,b,c,rgb,kind=PLAIN,shade=1,flat=false)=>{const n=unit(cross(sub(b,a),sub(c,a))),q=[a,b,c];out.push({k,p:q.flatMap(p=>to(inv[k],p)),n:unit(sub(to(inv[k],n),to(inv[k],[0,0,0]))),rgb,kind,shade:q.map(p=>min(1.55,shade*(flat?1:shut(p,n)))),dust:q.map(grime)})}
  const kindOf=c=>ACCENT.has(c)?TEAM:CREAM.has(c)?CRM:PLAIN,rgbOf=c=>pack.pal[c].map(x=>x/255)
  const solid=(out,s,F,C)=>F.forEach((f,j)=>tri(out,s.k,s.P[f[0]],s.P[f[1]],s.P[f[2]],rgbOf(C[j]),kindOf(C[j])))
  for(const s of S)solid(base,s,s.F,s.C)
  // farther off: the big solids first, with fewer sides, until the allowance is spent
  const order=S.slice().sort((a,b)=>b.size-a.size)
  for(const [out,cap,k,least] of [[mid,1500,.45,.05],[far,560,.3,.12]])for(const s of order){if(s.size<least||out.length>=cap)break;const F=s.F.length<=12||s.F.length===40&&s.size>(out===mid?3:5)||out===mid&&s.size>3?s.F:halve(s.P,s.F)||simplify(s.P,s.F,max(12,ceil(s.F.length*k)));const vote={};for(const c of s.C)vote[c]=(vote[c]||0)+1;const c=+Object.keys(vote).sort((a,b)=>vote[b]-vote[a])[0];solid(out,s,F,F===s.F?s.C:F.map(()=>c))}
  // --- dressing. Flat faces of the box-shaped solids carry the additions; a ray test keeps them off anything already there.
  const hits=(p,d,reach)=>{ // first thing hit within reach, or anything we are inside of
   let t0=9;for(const s of S){let ok=true;for(let a=0;a<3&&ok;a++){const q=p[a]+d[a]*3;if(max(p[a],q)<s.lo[a]||min(p[a],q)>s.hi[a])ok=false}if(!ok)continue
    for(const f of s.F){const a=s.P[f[0]],e=sub(s.P[f[1]],a),g=sub(s.P[f[2]],a),h=cross(d,g),q=dot(e,h);if(abs(q)<1e-9)continue;const r=sub(p,a),u=dot(r,h)/q;if(u<0||u>1)continue;const w=cross(r,e),x=dot(d,w)/q;if(x<0||u+x>1)continue;const t=dot(g,w)/q;if(t>1e-4&&t<3&&(t<reach||q<0))t0=min(t0,t)}}
   return t0<9}
  const faces=[];for(const s of S){if(s.F.length!==12)continue;const N=s.F.map(f=>unit(cross(sub(s.P[f[1]],s.P[f[0]]),sub(s.P[f[2]],s.P[f[0]])))),used=new Set()
   for(let a=0;a<12;a++)for(let b=a+1;b<12;b++){if(used.has(a)||used.has(b)||dot(N[a],N[b])<.9995)continue;const sh=s.F[a].filter(q=>s.F[b].includes(q));if(sh.length!==2)continue;used.add(a);used.add(b)
    const A=s.P[s.F[a].find(q=>!sh.includes(q))],B=s.P[s.F[b].find(q=>!sh.includes(q))],[c,d]=sh.map(q=>s.P[q]),n=N[a],e1=sub(c,A),e2=sub(d,A),w1=min(len(e1),len(sub(B,d))),w2=min(len(e2),len(sub(B,c))),ref=n[1]>.7?[0,0,-1]:[0,1,0],swap=abs(dot(unit(e1),ref))>abs(dot(unit(e2),ref))
    let vv=unit(swap?e1:e2);if(dot(vv,ref)<0)vv=vv.map(x=>-x);const u=unit(cross(n,vv));vv=cross(u,n)
    faces.push({s,k:s.k,name:U.parts[s.k],n,u,v:vv,c:[0,1,2].map(q=>(A[q]+B[q]+c[q]+d[q])/4),w:swap?w2:w1,h:swap?w1:w2,col:s.C[a],took:[]})}}
  for(const f of faces)f.area=f.w*f.h
  // a spot on a face: a small workbench with x across, y out of the face, z along it (forward on roofs, up on walls)
  const spot=(f,x,z)=>{const o=along(along(f.c,f.u,x),f.v,z),at=(a,b,c)=>along(along(along(o,f.u,a),f.n,b),f.v,c),rgb=rgbOf(f.col),kd=kindOf(f.col);let outs=[near]
   const put=(a,b,c,col,kind,shade)=>{for(const o of outs)tri(o,f.k,a,b,c,col,kind,shade,true)},quad=(a,b,c,d,col,kind,shade)=>{if(dot(cross(sub(b,a),sub(c,a)),sub(a,o))<0&&0)return;put(a,b,c,col,kind,shade);put(a,c,d,col,kind,shade)}
   const S0={face:[rgb,kd],
    // lod(1): also from middling distance; lod(2): always
    lod(n){outs=n===2?[near,mid,far]:n?[near,mid]:[near];return S0},
    // a flat patch 3 cm or more off the surface
    flat(x,y,z,w,h,col,kind=PLAIN,shade=1){quad(at(x-w/2,y,z+h/2),at(x+w/2,y,z+h/2),at(x+w/2,y,z-h/2),at(x-w/2,y,z-h/2),col,kind,shade);return S0},
    box(x,y,z,w,t,h,col,kind=PLAIN,shade=1,taper=1){const q=(a,b,c)=>{const m=b>0?taper:1;return at(x+a*w/2*m,y+(b+1)*t/2,z+c*h/2*m)}
     quad(q(-1,1,1),q(1,1,1),q(1,1,-1),q(-1,1,-1),col,kind,shade*1.06);quad(q(-1,-1,1),q(1,-1,1),q(1,1,1),q(-1,1,1),col,kind,shade*.95);quad(q(1,-1,-1),q(-1,-1,-1),q(-1,1,-1),q(1,1,-1),col,kind,shade*.85);quad(q(1,-1,1),q(1,-1,-1),q(1,1,-1),q(1,1,1),col,kind,shade*.9);quad(q(-1,-1,-1),q(-1,-1,1),q(-1,1,1),q(-1,1,-1),col,kind,shade*.9);return S0},
    // a round bar from one place to another
    rod(a,b,r,col,sides=6,kind=PLAIN,shade=1,r2=r){const A=at(...a),B=at(...b),d=unit(sub(B,A)),x=unit(cross(d,abs(d[1])<.9?[0,1,0]:[1,0,0])),y=cross(d,x),ring=(P,r)=>Array.from({length:sides},(_,j)=>along(along(P,x,cos(j/sides*2*PI)*r),y,sin(j/sides*2*PI)*r)),R0=ring(A,r),R1=ring(B,r2)
     for(let j=0;j<sides;j++){const m=(j+1)%sides;quad(R0[j],R0[m],R1[m],R1[j],col,kind,shade)}for(let j=1;j<sides-1;j++){put(R1[0],R1[j],R1[j+1],col,kind,shade);put(R0[0],R0[j+1],R0[j],col,kind,shade)}return S0}}
   return S0}
  // claim room for something w x h, t tall at x, z on a face; null if it is taken or covered
  const claim=(f,x,z,w,h,t)=>{if(abs(x)+w/2>f.w/2-.02||abs(z)+h/2>f.h/2-.02||f.took.some(q=>abs(q[0]-x)<(q[2]+w)/2+.03&&abs(q[1]-z)<(q[3]+h)/2+.03))return null
   for(const [a,b] of [[0,0],[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]])if(hits(along(along(along(f.c,f.u,x+a*w*.47),f.v,z+b*h*.47),f.n,.02),f.n,t+.06))return null
   f.took.push([x,z,w,h]);return spot(f,x,z)}
  const tryAt=(f,w,h,t,n=7)=>{for(let j=0;j<n;j++){const s=claim(f,(rnd()-.5)*(f.w-w-.08),(rnd()-.5)*(f.h-h-.08),w,h,t);if(s)return s}return null}
  // the things there are to add
  const Z=min(1.25,max(.62,U.scale)) // big machines carry bigger fittings, but a hatch is a hatch
  const hatch=(f)=>{const q=.62*Z,s=tryAt(f,q+.08,q+.08,.2);if(!s)return 0;s.lod(1).box(0,0,0,q+.06,.07,q+.06,...s.face,.55).box(0,.05,0,q-.08,.1,q-.08,...s.face,1.12,.86);s.lod(0).box(0,.14,-.12*Z,.2*Z,.05,.05,STEEL).box(-.2*Z,.04,q/2,.1,.09,.08,STEEL).box(.2*Z,.04,q/2,.1,.09,.08,STEEL);return 1}
  const vent=(f)=>{const w=min(.85*Z,f.w-.12),h=.5*Z;if(w<.3)return 0;const s=tryAt(f,w,h,.12);if(!s)return 0;s.lod(1).box(0,0,0,w,.06,h,STEEL,PLAIN,.9);s.flat(0,.085,0,w-.1,h-.1,BLACK);for(let j=0;j<4;j++)s.lod(0).box(0,.07,(j-1.5)*h*.21,w-.12,.05,.045,STEEL,PLAIN,1.5);return 1}
  const crate=(f,t)=>{const w=(.34+rnd()*.3)*Z,h=(.3+rnd()*.25)*Z,b=(.22+rnd()*.16)*Z,s=tryAt(f,w,h,b);if(!s)return 0;const c=pick([TAN,CANVAS,STEEL,s.face[0]]),k=c===s.face[0]?s.face[1]:PLAIN;s.lod(1).box(0,0,0,w,b,h,c,k,.92);s.lod(0).box(0,b,0,w+.04,.035,h+.04,c,k,1.15).box(w*.22,0,h/2,.06,b+.05,.04,BLACK).box(-w*.22,0,h/2,.06,b+.05,.04,BLACK);return 1}
  const cans=(f)=>{const n=2+floor(rnd()*2),w=n*.2*Z,h=.34*Z,s=tryAt(f,w,h,.42*Z);if(!s)return 0;for(let j=0;j<n;j++)s.lod(1).box((j-(n-1)/2)*.2*Z,0,0,.16*Z,.36*Z,.3*Z,j===0?TAN:CANVAS,PLAIN,1.1-j*.14,.92);s.lod(0).box(0,.2*Z,0,w+.02,.04,h,BLACK);return 1}
  const roll=(f)=>{const L=min(f.w-.1,(.8+rnd()*.5)*Z),r=.13*Z;if(L<.5)return 0;const s=tryAt(f,L,r*2.1,r*2.1);if(!s)return 0;s.lod(1).rod([-L/2,r,0],[L/2,r,0],r,pick([TAN,CANVAS]),6);for(const x of [-.3,.27])s.lod(0).box(x*L,0,0,.06,r*2.1,r*2.12,BLACK);return 1}
  // seams at uneven places, and a pale worn edge on two sides
  const seams=(f)=>{const s=spot(f,0,0),w=f.w,h=f.h,n=f.area>4?3:f.area>1.2?2:1;s.lod(f.area>1.5?1:0);for(let j=0;j<n;j++){const cutX=rnd()<w/(w+h),a=(rnd()-.5)*.62;if(cutX)strip(f,s,a*w,0,.055,h-.06,.5);else strip(f,s,0,a*h,w-.06,.055,.5)}}
  const strip=(f,s,x,z,w,h,shade)=>{const long=max(w,h),n=max(1,ceil(long/.45)),lie=w>h;let run=null;for(let j=0;j<=n;j++){const m=(j+.5)/n-.5,free=j<n&&!hits(along(along(along(f.c,f.u,x+(lie?m*w:0)),f.v,z+(lie?0:m*h)),f.n,.012),f.n,.08);if(free&&run==null)run=j;if(!free&&run!=null){const a=run/n-.5,b=j/n-.5,c=(a+b)/2;s.flat(x+(lie?c*w:0),.03,z+(lie?0:c*h),lie?(b-a)*w:w,lie?h:(b-a)*h,...s.face,shade);run=null}}}
  const edges=(f)=>{const s=spot(f,0,0).lod(0);for(const e of [1,-1]){if(rnd()<.85)strip(f,s,e*(f.w/2-.035),0,.05,f.h-.04,1.42);if(rnd()<.85)strip(f,s,0,e*(f.h/2-.035),f.w-.04,.05,1.42)}}
  // a figure painted on a patch of team colour. Every bar is there; the shader shows those of the vehicle's own number
  const number=(f,q)=>{for(const g of [q,q*.75,q*.55]){const w=g*1.5,h=g*1.25,s=tryAt(f,w,h,.06,12);if(!s)continue;const own=kindOf(f.col)===TEAM;s.lod(2);if(own)s.flat(0,.035,0,w,h,BLACK,PLAIN,2);else s.flat(0,.035,0,w,h,WHITE,TEAM);s.lod(1);for(let d=0;d<2;d++)BARS.forEach(([x,y,bw,bh],j)=>s.flat((.5-d)*g*.66-x*g*.46,.07,y*g*.42,bw*g*.46,bh*g*.42,WHITE,DIGIT+d*7+j,1.1));return 1}return 0}
  const band=(f)=>{const w=min(.34*Z,f.w*.22),z=0,x=(rnd()<.5?-1:1)*f.w*(.12+rnd()*.2),s=spot(f,0,0).lod(1);if(kindOf(f.col)===TEAM)return;const c=s.face;s.face=[WHITE,TEAM];strip(f,s,x,z,w,f.h-.08,1);s.face=c}
  const lamps=(f)=>{const w=.24*Z;let n=0;for(const e of [-1,1]){const s=claim(f,e*(f.w/2-w*.72),min(f.h*.18,f.h/2-w*.55),w,w*.8,.12);if(!s)continue;n++;s.lod(1).box(0,0,0,w,.1,w*.8,STEEL);s.box(0,.09,0,w*.72,.04,w*.52,LAMP,LIT)}return n}
  const hooks=(f)=>{let n=0;for(const e of [-1,1]){const s=claim(f,e*f.w*.27,-f.h/2+.14,.16,.2,.2);if(!s)continue;n++;s.lod(0).box(0,0,.03,.14,.16,.05,STEEL,PLAIN,1.4).box(0,.12,-.03,.14,.05,.12,TAN,TEAM,1)}return n}
  const pipes=(f)=>{const s=tryAt(f,.52*Z,.34*Z,.3);if(!s)return 0;for(const e of [-1,1]){s.lod(1).rod([e*.14*Z,0,-.05],[e*.14*Z,.3*Z,.1*Z],.09*Z,STEEL,6,PLAIN,1.25);s.lod(0).rod([e*.14*Z,.3*Z,.1*Z],[e*.14*Z,.31*Z,.105*Z],.06*Z,BLACK,6)}return 1}
  const aerial=(f)=>{const h=(1.1+rnd()*.9)*Z,s=claim(f,(rnd()<.5?-1:1)*(f.w/2-.14),-(f.h/2-.14),.16,.16,h);if(!s)return 0;s.lod(1).box(0,0,0,.14,.12,.14,STEEL).rod([0,.1,0],[.05,h,-.18],.03,BLACK,4,PLAIN,1,.018);s.box(.05,h,-.18,.07,.1,.07,WHITE,TEAM,1.2);return 1}
  const eye=(f)=>{const s=tryAt(f,.24*Z,.2*Z,.16);if(!s)return 0;s.lod(1).box(0,0,0,.24*Z,.14,.2*Z,STEEL);s.lod(0).box(0,.13,0,.15*Z,.03,.11*Z,GLASS,LIT);return 1}
  // --- who gets what: roofs first (that is what the camera sees), biggest faces first, everything counted so no machine is smothered
  const up=faces.filter(f=>f.n[1]>.72&&min(f.w,f.h)>.28).sort((a,b)=>b.area-a.area),side=faces.filter(f=>abs(f.n[1])<.6&&min(f.w,f.h)>.24).sort((a,b)=>b.area-a.area)
  const body=/Core|Torso|Slew|Frame/,left={number:2,hatch:2,vent:3,crate:5,cans:2,roll:2,aerial:2,band:2,eye:2,lamps:2,pipes:1,hooks:4},go=(n,fn,f)=>{if(left[n]>0&&fn(f)){left[n]--;return true}return false}
  up.slice(0,16).forEach((f,j)=>{
   const main=body.test(f.name),wheel=/Wheel|Fan|Strut|Pincer|Anchor/.test(f.name)
   if(!wheel&&f.area>.55){if(j<8&&min(f.w,f.h)>.7&&left.number)go('number',f=>number(f,min(1.15,min(f.w/1.6,f.h/1.4))*.8),f)
    if(main&&min(f.w,f.h)>.95)go('hatch',hatch,f)
    if(main&&min(f.w,f.h)>.62)go('vent',vent,f)
    if(main&&f.area>.9){go('roll',roll,f);go('crate',crate,f);go('crate',crate,f)}
    if(main&&f.area>1.4)go('cans',cans,f)
    if(main)go('aerial',aerial,f);if(rnd()<.6)go('eye',eye,f)}
   else if(!wheel&&f.area>.25&&rnd()<.7)go('crate',crate,f)
   if(!wheel&&f.area>1&&left.band>0&&f.w>.8&&rnd()<.75){band(f);left.band--}
   if(f.area>.5)seams(f);if(f.area>.3)edges(f)})
  side.slice(0,26).forEach(f=>{const main=body.test(f.name)
   if(main&&f.n[2]<-.6&&f.w>.6&&f.c[1]<U.hi[1]*.75){go('lamps',lamps,f);if(!air&&f.c[1]<2)go('hooks',hooks,f)}
   else if(main&&f.n[2]>.6&&f.w>.6){go('pipes',pipes,f);if(!air&&f.c[1]<2)go('hooks',hooks,f);go('vent',vent,f);if(f.h>.45)go('cans',cans,f)}
   else if(main&&abs(f.n[0])>.6&&f.area>.6&&rnd()<.6)go('crate',crate,f)
   if(f.area>.6)seams(f)})
  // barrels and tubes: a sleeve part-way along and a ring of team colour near the end
  let guns=4;for(const s of order){if(!guns||s.F.length!==40||!/Payload|Arm/.test(U.parts[s.k]))continue;const cnt=s.P.map(()=>0);for(const f of s.F)for(const q of f)cnt[q]++;const ends=cnt.map((c,q)=>c>=10?q:-1).filter(q=>q>=0);if(ends.length!==2)continue
   let [a,b]=ends.map(q=>s.P[q]);if(b[2]>a[2])[a,b]=[b,a];const L=len(sub(b,a)),r=len(sub(s.P[s.F[0].find(q=>!ends.includes(q))],a)),rr=min(r,min(...s.P.filter((_,q)=>!ends.includes(q)).map(p=>min(len(sub(p,a)),len(sub(p,b))))));if(L<rr*5||rr<.06)continue;guns--
   const f={k:s.k,c:a,u:[1,0,0],n:[0,1,0],v:[0,0,1],col:0},w=spot(f,0,0),m=q=>{const p=along(a,sub(b,a),q);return [p[0]-a[0],p[1]-a[1],p[2]-a[2]]};w.lod(1).rod(m(.22),m(.42),rr*1.28,STEEL,8,PLAIN,1.1);w.rod(m(.86),m(.93),rr*1.22,WHITE,8,TEAM)}
  // gasbags and round hulls: patches and seams laid on the curve, found by rays from above
  if(air)for(let j=0,n=0;j<70&&n<(U.type==='Aerostats'?16:5);j++){
   const p=[U.lo[0]+rnd()*(U.hi[0]-U.lo[0]),U.hi[1]+.5,U.lo[2]+rnd()*(U.hi[2]-U.lo[2])];let best=99,hf=null,hs=null
   for(const s of S){if(s.F.length<80||p[0]<s.lo[0]||p[0]>s.hi[0]||p[2]<s.lo[2]||p[2]>s.hi[2]||min(s.hi[0]-s.lo[0],s.hi[1]-s.lo[1],s.hi[2]-s.lo[2])<.5)continue;s.F.forEach((f,q)=>{const a=s.P[f[0]],e=sub(s.P[f[1]],a),g=sub(s.P[f[2]],a),d=[0,-1,0],h=cross(d,g),k=dot(e,h);if(abs(k)<1e-9)return;const r=sub(p,a),u=dot(r,h)/k;if(u<0||u>1)return;const w=cross(r,e),x=dot(d,w)/k;if(x<0||u+x>1)return;const t=dot(g,w)/k;if(t>0&&t<best){best=t;hf=unit(cross(e,g));hs=[s,s.C[q]]}})}
   if(!hf||hf[1]<.35||!CREAM.has(hs[1]))continue
   const u=unit(cross(hf,[0,0,-1])),big=U.type==='Aerostats',f={k:hs[0].k,s:hs[0],n:hf,u,v:cross(u,hf),c:[p[0],p[1]-best,p[2]],w:3,h:3,col:hs[1],took:[]},s=spot(f,0,0);n++
   if(n===1&&big){left.number=1;number(f,1.5);continue}
   const w=(big?.5+rnd()*.7:.22),h=(big?.4+rnd()*.6:.3);if(hits(along(f.c,hf,.03),hf,.1))continue
   if(n%4===0)s.lod(1).box(0,0,0,.3*Z,.14,.3*Z,STEEL,PLAIN,1.3,.8);else s.lod(big?1:0).box(0,-.05,0,w,.11,h,...(n%5===1?[WHITE,TEAM]:s.face),n%5===1?1:.72)}
  const M={lists:[base.concat(near),mid,far]};models.set(i,M);return M}
 // the paint of one triangle corner, as the hangar's plain mesh needs it (the battlefield does the same in its shader)
 const colour=(t,j,team)=>{const paint=PAINT[team];let c=t.rgb;if(t.kind===LIT)return c;if(t.kind===TEAM&&(paint||c===WHITE||c===TAN))c=(paint||PAINT[0]).accent;else if(t.kind===CRM&&paint?.cream)c=[c[0]*paint.cream,c[1]*paint.cream*.9,c[2]*paint.cream*.84]
  return c.map((x,q)=>x*t.shade[j]*(1-t.dust[j])+DUST[q]*t.dust[j])}
 const geometry=(i,team)=>{
  const key=i+':'+team;if(cache.has(key))return cache.get(key)
  const no=[floor((i+1)/10),(i+1)%10],L=model(i).lists[0].filter(t=>t.kind<DIGIT||LITBARS[no[floor((t.kind-DIGIT)/7)]]>>(t.kind-DIGIT)%7&1),n=L.length*3,p=new Float32Array(n*3),c=new Float32Array(n*3),si=new Float32Array(n*4),sw=new Float32Array(n*4)
  L.forEach((t,a)=>{p.set(t.p,a*9);for(let j=0;j<3;j++){c.set(colour(t,j,team),a*9+j*3);si[(a*3+j)*4]=t.k;sw[(a*3+j)*4]=1}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('color',new T.BufferAttribute(c,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.computeVertexNormals()
  cache.set(key,g);return g}
 // one vehicle on its own, as a skinned mesh whose parts are bones: the hangar's turntable
 const mesh=(i,team,mat)=>{const U=pack.units[i],bones=U.parts.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;return b}),m=new T.SkinnedMesh(geometry(i,team),mat);m.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4());m.frustumCulled=false;m.layers.enable(1);return m}
 return {units:pack.units,mesh,part,model}
}
const HEAD=`
 uniform highp usampler2D triMap;uniform highp sampler2D partMap;
 attribute vec2 block; // first corner of the block, first part of the vehicle
 // a tiny random number for a triangle, the same every frame
 float dice(float n){return fract(sin(n*12.9898)*43758.5453);}
`
const BODY=`
 {int id=int(block.x)+int(position.x);uvec4 q=texelFetch(triMap,ivec2(id&2047,id>>11),0);
 int k=int(block.y)+int(q.w>>16&255u),bx=(k&127)*4,by=k>>7;
 vec4 r0=texelFetch(partMap,ivec2(bx,by),0),r1=texelFetch(partMap,ivec2(bx+1,by),0),r2=texelFetch(partMap,ivec2(bx+2,by),0),look=texelFetch(partMap,ivec2(bx+3,by),0);
 // look: brightness, hit flash, seconds since it was wrecked (-1 alive), team + 2 x its number
 pos=(vec3(q.x&65535u,q.x>>16,q.y&65535u)-32768.)*float(q.w>>24)*8e-6;
 vec2 o=vec2(q.y>>16&255u,q.y>>24)/127.-1.;nor=vec3(o,1.-abs(o.x)-abs(o.y));if(nor.z<0.)nor.xy=(1.-abs(nor.yx))*vec2(nor.x<0.?-1.:1.,nor.y<0.?-1.:1.);nor=normalize(nor);
 mm=transpose(mat4(r0,r1,r2,vec4(0.,0.,0.,1.)));
 lin=vec3(q.z&255u,q.z>>8&255u,q.z>>16&255u)/255.;lin*=lin;
 int kind=int(q.z>>24),team=int(look.w)&1,num=int(look.w)>>1;float shade=float(q.w&255u)/160.,dust=float(q.w>>8&255u)/255.;
 if(kind==1)lin=team==0?vec3(.05,.5,.43):vec3(.72,.055,.03);
 else if(kind==2&&team==1)lin*=vec3(.74,.666,.622);
 else if(kind>=8){int d=kind<15?num/10:num%10,bar=(kind-8)%7,lit=d==0?63:d==1?6:d==2?91:d==3?79:d==4?102:d==5?109:d==6?125:d==7?7:d==8?127:111;if((lit>>bar&1)==0)pos=vec3(0.);}
 if(kind!=3)lin=mix(lin*shade,vec3(.56,.3,.15),dust);
 lin*=look.x;flashI=look.y;
 if(look.z>=0.){ // a wreck: buckled plates, soot, rust and pale ash, and plates that glow while it is fresh
  float tri=float(id/3),h=dice(tri),h2=dice(tri+.37),sum=dot(lin,vec3(.33));vec3 w=vec3(num)*.7+pos*2.3;
  pos+=.13*vec3(sin(w.y+w.z*1.7),sin(w.x*1.3+w.z),sin(w.x+w.y*1.9))*min(1.,look.z*3.);
  lin=vec3(.035,.03,.034)+sum*.13;if(h<.24)lin=mix(lin,vec3(.2,.075,.03),.75);else if(h>.86)lin+=.1;
  // the heat runs from corner to corner, so it lies in streaks rather than whole plates
  float at=dice(dot(floor(pos*2.4),vec3(1.,7.3,13.7))),hot=exp(-look.z*.3)*.95-at*1.05-h2*.12;if(hot>0.)lin=mix(lin,vec3(.95,.1+.3*hot,.012),min(1.,hot*2.6));}
 }`
const BLOCK=64*3
// every vehicle on the battlefield, in one draw call and one for the shadows
export function createVehicles(world,paper,fleet){
 let data=new Uint32Array(2048*64*4),top=0,types=new Map(),partN=0,rows=16,room=4096,tMap=null,pMap=null,t=0
 const uni={triMap:{value:null},partMap:{value:null}},mat=paper.paintWith({head:HEAD,body:BODY,uniforms:uni}),L=new T.Matrix4(),W=new T.Matrix4()
 const corner=new Float32Array(BLOCK*3);for(let i=0;i<BLOCK;i++)corner[i*3]=i
 const layer=(name)=>{const g=new T.InstancedBufferGeometry(),b=new T.InstancedBufferAttribute(new Float32Array(room*2),2);b.setUsage(T.DynamicDrawUsage);g.setAttribute('position',new T.BufferAttribute(corner,3));g.setAttribute('block',b);g.instanceCount=0;const m=new T.Mesh(g,mat);m.name=name;m.frustumCulled=false;m.matrixAutoUpdate=false;world.add(m);return {m,g,b,n:0}}
 const seen=layer('Vehicles'),cast=layer('Vehicles_shadow');paper.hook(cast.m);cast.m.layers.set(2)
 const newParts=()=>{const old=pMap;pMap=new T.DataTexture(new Float32Array(512*rows*4),512,rows,T.RGBAFormat,T.FloatType);pMap.minFilter=pMap.magFilter=T.NearestFilter;if(old){pMap.image.data.set(old.image.data);old.dispose()}uni.partMap.value=pMap}
 const newTris=()=>{if(tMap)tMap.dispose();tMap=new T.DataTexture(data,2048,data.length/8192,T.RGBAIntegerFormat,T.UnsignedIntType);tMap.internalFormat='RGBA32UI';tMap.minFilter=tMap.magFilter=T.NearestFilter;tMap.unpackAlignment=4;uni.triMap.value=tMap}
 newParts();newTris()
 const byte=x=>min(255,max(0,Math.round(x)))
 // write a type's triangles into the texture, once
 function open(i){
  if(types.has(i))return types.get(i)
  const M=fleet.model(i),spans=M.lists.map(list=>{
   const blocks=ceil(list.length/64),first=top;top+=blocks*BLOCK;if(top*4>data.length){let n=data.length;while(n<top*4)n*=2;const d=new Uint32Array(n);d.set(data);data=d;newTris()}
   data.fill(0,first*4,top*4)
   list.forEach((f,a)=>{let big=0;for(const x of f.p)big=max(big,abs(x));const q=min(255,max(1,ceil(big/(32700*8e-6)))),s=1/(q*8e-6);const [x,y,z]=f.n,l=abs(x)+abs(y)+abs(z);let ox=x/l,oy=y/l;if(z<0){const a=(1-abs(oy))*(ox<0?-1:1),b=(1-abs(ox))*(oy<0?-1:1);ox=a;oy=b}
    const nn=byte(ox*127+127)|byte(oy*127+127)<<8,cc=byte(sqrt(f.rgb[0])*255)|byte(sqrt(f.rgb[1])*255)<<8|byte(sqrt(f.rgb[2])*255)<<16
    for(let j=0;j<3;j++){const o=(first+a*3+j)*4,P=c=>Math.round(f.p[j*3+c]*s)+32768;data[o]=(P(0)|P(1)<<16)>>>0;data[o+1]=(P(2)|nn<<16)>>>0;data[o+2]=(cc|f.kind<<24)>>>0;data[o+3]=(byte(f.shade[j]*160)|byte(f.dust[j]*255)<<8|f.k<<16|q<<24)>>>0}})
   return [first,blocks,list.length]})
  tMap.needsUpdate=true;types.set(i,spans);return spans}
 const add=(l,[first,blocks],part)=>{for(let j=0;j<blocks&&l.n<room;j++){l.b.array[l.n*2]=first+j*BLOCK;l.b.array[l.n*2+1]=part;l.n++}}
 let order=0
 return {fleet,
  // now: the battle clock, if there is one to give
  begin(now=0){t=now;partN=0;seen.n=cast.n=0;order=0},
  // place(k, matrix) may move a part on its own, which is how wrecks come apart. id gives it a number of its own; age is the seconds
  // since it was wrecked (known by its dark tone if not given)
  put(i,team,M,{moving,phase,action,yaw,tone,flash,place,dist=0,id=order,age}){
   const S=open(i),U=fleet.units[i],n=U.parts.length;order++
   if(partN+n>rows*128){if(rows>=128)return;rows*=2;newParts()}
   if(seen.n+S[0][1]>room||cast.n+S[2][1]>room)return
   const dead=age!=null||tone[0]<.3,A=pMap.image.data,look=dead?1:tone[0],since=dead?age??40:-1,no=team+2*((id*37+i*7+11)%89+10)
   for(let k=0,o=partN*16;k<n;k++,o+=16){const act=action>=0&&(U.under[k]||!moving);fleet.part(i,k,act?2:moving?1:0,act?action:phase,yaw,L);W.multiplyMatrices(M,L);if(place)place(k,W)
    const e=W.elements;A[o]=e[0];A[o+1]=e[4];A[o+2]=e[8];A[o+3]=e[12];A[o+4]=e[1];A[o+5]=e[5];A[o+6]=e[9];A[o+7]=e[13];A[o+8]=e[2];A[o+9]=e[6];A[o+10]=e[10];A[o+11]=e[14];A[o+12]=look;A[o+13]=flash;A[o+14]=since;A[o+15]=no}
   add(seen,S[dist<98?0:dist<235?1:2],partN);add(cast,S[2],partN);partN+=n},
  end(){for(const l of [seen,cast]){l.g.instanceCount=l.n;l.m.visible=l.n>0;l.b.needsUpdate=true}pMap.needsUpdate=partN>0},
  // a new battle has other vehicles: let go of the ones not on the field
  clear(){types.clear();top=0;seen.n=cast.n=0;this.end()}}
}
