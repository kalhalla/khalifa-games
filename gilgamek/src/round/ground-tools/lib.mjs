// Lays out one battlefield: hand-written bones, and a solver that finds each building a legal spot close to where it was asked for.
import {KIND} from '../ground/src/duel/places.mjs'
const {hypot,cos,sin,PI,atan2,min,max,abs,round}=Math
export const smooth=(R,st=3)=>{const o=[];const q=(a,c,b)=>{const n=max(2,Math.ceil((hypot(c[0]-a[0],c[1]-a[1])+hypot(b[0]-c[0],b[1]-c[1]))/st));for(let i=0;i<n;i++){const t=i/n,u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}}
 let a=R[0];for(let i=1;i<R.length-1;i++){const e=i===R.length-2?R[i+1]:[(R[i][0]+R[i+1][0])/2,(R[i][1]+R[i+1][1])/2];q(a,R[i],e);a=e}if(R.length===2)q(a,[(a[0]+R[1][0])/2,(a[1]+R[1][1])/2],R[1]);o.push(R[R.length-1]);return o}
export const pd=(L,x,y)=>{let b=1e9,at=0;for(let i=1;i<L.length;i++){const [ax,ay]=L[i-1],[bx,by]=L[i],dx=bx-ax,dy=by-ay,t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),d=hypot(x-ax-dx*t,y-ay-dy*t);if(d<b){b=d;at=[ax+dx*t,ay+dy*t,atan2(dy,dx)]}}return [b,at]}
export const feet=(k,x,y,rot)=>{const a=rot*PI/180;return KIND[k].foot.map(([d,r])=>[x+cos(a)*d,y+sin(a)*d,r])}
export function site(seed,spec){
 let q=seed;const r=()=>((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296)
 const roads=spec.roads.map(R=>smooth(R)),W=spec.roadW,ways=spec.ways.map(R=>smooth(R)),rail=spec.rail
 const circ=spec.rocks.map(([x,y,r],i)=>[x,y,r,'r'+i,'rock']),build=[],fail=[]
 const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2]
 // which compounds touch
 const near=(id,lim=3)=>{const s=new Set();const m=circ.filter(c=>c[3]===id);for(const c of circ)if(c[3]!==id&&m.some(a=>gap(a,c)<lim))s.add(c[3]);return s}
 function legal(k,x,y,rot,o={}){
  const f=feet(k,x,y,rot),lo=o.min??1.7
  for(const [a,b,R] of f){
   if(abs(b)+R>79.5||a+R>141)return 'edge'
   if(a-R<-96&&abs(b)-R<60)return 'landing'
   if(hypot(a-112,b)-R<14.3)return 'beacon'
   for(const [px,py,pr] of spec.pads)if(!(k==='shuttle'&&hypot(a-px,b-py)<pr)&&hypot(a-px,b-py)<pr+R+1)return 'pad'
   if(spec.plaza&&k!=='statue'&&hypot(a-spec.plaza[0],b-spec.plaza[1])<spec.plaza[2]+R)return 'pad'}
  const tight=new Set(),mid=new Set()
  for(const c of circ){let g=1e9;for(const a of f)g=min(g,gap(a,c));if(g<lo)return 'overlap';if(g<2.95)tight.add(c[3]);else if(g<8.05)mid.add(c[3])}
  for(const m of mid){if(tight.has(m))continue;const n=near(m);let ok=false;for(const t of tight)if(n.has(t))ok=true;if(!ok)return 'trap'}
  if(o.touch!=null&&!tight.has(o.touch))return 'apart'
  for(const [a,b,R] of f){
   for(let i=0;i<roads.length;i++)if(pd(roads[i],a,b)[0]<W[i]/2+R+.6)return 'road'
   for(const w of ways)if(pd(w,a,b)[0]<5.6+R)return 'way'
   if(spec.runway&&pd([[spec.runway[0],spec.runway[1]],[spec.runway[2],spec.runway[3]]],a,b)[0]<R+spec.runway[4]/2+1)return 'road'
   if(rail&&pd(rail,a,b)[0]<R+2.6)return 'rail'}
  if(!o.same){for(const b of build)if(b[0]===k&&hypot(b[1]-x,b[2]-y)<(k==='house'||k==='shack'||k==='stack'?13:24))return 'same'}
  return ''}
 function put(k,x,y,rot){rot=((round(rot)%360)+360)%360;const id=build.length;build.push([k,round(x*2)/2,round(y*2)/2,rot]);for(const [a,b,R] of feet(k,...build[id].slice(1)))circ.push([a,b,R,id,k]);return id}
 const face=(x,y)=>{let b=1e9,p=null;roads.forEach((R,i)=>{const [d,at]=pd(R,x,y);if(d<b){b=d;p=at}});return atan2(p[1]-y,p[0]-x)*180/PI+90}
 // find the legal spot nearest to x,y
 function find(k,x,y,rot,o={}){let best=null,why={};const rad=o.r??16;for(let i=0;i<(o.n??2600);i++){const a=r()*6.283,d=rad*r()**.7*(i?1:0),X=round((x+cos(a)*d)*2)/2,Y=round((y+sin(a)*d)*2)/2,ro=round((rot??face(X,Y))+(r()-.5)*(o.turn??16)+(o.quarter&&r()<.5?90:0)),w=legal(k,X,Y,ro,o);if(w){why[w]=(why[w]||0)+1;continue}const c=d+(o.touch!=null?hypot(X-x,Y-y)*.4:0);if(!best||c<best[0])best=[c,X,Y,ro]}
  if(!best){fail.push([k,x,y,JSON.stringify(why)]);return -1}return put(k,...best.slice(1))}
 // a compound: the first building near x,y facing its road, the rest packed round it at their own angles
 const lot=(x,y,ks,o={})=>{const a=find(ks[0],x,y,o.rot,o);if(a<0)return;let last=a;const ids=[a];const base=build[a][3];for(const k of ks.slice(1)){let id=-1;for(const t of [last,...ids])if(id<0){const [,bx,by]=build[t];const f=fail.length;id=find(k,bx,by,base,{...o,r:30,touch:t,turn:34,quarter:1,n:1500});if(id<0&&t!==ids[ids.length-1])fail.length=f}if(id>=0){ids.push(id);last=id}}return ids}
 spec.fill({lot,find,put,legal,r,build,fail})
 return {spec,build,circ,fail,roads,ways}
}
