import {PLACE,KIND,footprints} from './places.mjs'
import {FLEET,AURA_R,DEF_V,ATT_V,fixPicks} from './fleet.mjs'
import {think,teamsFor,sendTeams,setAct,bark,dive} from './brain.mjs'
// Mars Wars, link test: one territory, one battle. The defender's plan runs itself; the attacker gives orders.
// Adapted from Uruk Front's rules (../front/sim.mjs) for a small field: squads of marines and three squads of Mars Fleet vehicles a side.
// Who thinks what (teams, cover, first aid, vehicle roles, the two computer generals) is in brain.mjs; this file is the field and the shooting.
// Pure data and maths, 30 steps a second. The same seed, plan and orders give the same battle.
// the field is 285 x 160 m, five times the area of the first one, so everyone moves faster and the clock is longer
export const F={W:285,H:160,HZ:30,DT:1/30,SHOT_V:70,BASE_R:6,BASE_HP:3000,MEK:.8,STRIDE:3.52,SPACING:9.5,HALT:.82,BREAK:.22,TIME:240,ZONE:20,HOME:36,PACE:1.42,
 // for balancing: chance a shot hits a man behind something low; how often men dive clear, are only wounded; a grenade's bite; how hard shells are on buildings
 COVER:.7,DIVE:.75,WOUND:.38,NADE:15,WRECK:9,
 // the attackers have to cross the open against cover and a gun: they take this share of the damage
 GRIT:.95,
 // what a street costs a fire team when another of its squad already uses it (1 is a whole extra stretch of ground)
 LANE:.2}
export const TYPES={
 // marines are small and hard for a big gun to hit, close together, and make the most of a rock
 marine:{hp:20,speed:6.6,range:21,dmg:3.7,fire:.55,r:.9,scale:.26,rank:1,gap:2.9,small:.6,stride:5,label:'Rifles',marine:true}}
for(const v of FLEET)TYPES[v.id]={...v,speed:v.speed*F.PACE,small:0,fine:v.small||v.air}
// team 0 attacks from the landing line; team 1 defends the beacon
export const BASES=[{x:-128,y:0,name:'Landing line'},{x:112,y:0,name:'Beacon'}]
// Obstacles are circles: [x, y, radius, kind]. Kind 0 cliff, 2 building, 4 low (stops movement, not shots).
// A battle is fought on one of three places (places.mjs) or its mirror image; the region of Mars decides which.
// Six places if places.mjs has six; with only three, 3 to 5 are their mirror images.
export const LAYOUTS=[0,1,2,3,4,5].map(k=>{const P=PLACE[k]||PLACE[k%3],flip=!PLACE[k];return {name:P.name,place:P,flip,mesas:footprints(P,flip)}})
export const MESAS=[],COVER=[]
// Three rifle squads and three vehicle squads a side. The attacker's rifle squads are ten strong to the defender's eight,
// against cover, the beacon's gun and the clock.
export const RIFLES=[30,24],VEH=2
export const rosters=(att,def)=>[att,def].map((v,t)=>[...['1st Rifles','2nd Rifles','3rd Rifles'].map(n=>[n,'marine',RIFLES[t]]),...v.map(i=>[FLEET[i].name,FLEET[i].id,FLEET[i].n*VEH])])
export const SQUADS=6
export const STANCES=['Hold','Counter','Hunt']
export const START=[[-108,-32],[-106,26],[-102,-3],[-124,-50],[-124,46],[-128,-2]]
export const DEFAULT_PLAN=[[70,-14,0],[66,12,0],[92,34,1],[92,-22,0],[98,18,0],[100,-46,0]]
const {sin,cos,atan2,hypot,min,max,abs,PI,sqrt,floor,ceil,round}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v))
export const rnd=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const CELL=5,GC=F.W/CELL,GR=F.H/CELL,blocked=new Uint8Array(GC*GR)
let current=-1,torn=false
// What the ground looks like to the rules, rebuilt when the field changes or a building falls:
// SEE a 2 m raster of what stops a shot (0 clear, -1 rock, id+1 a structure); OH/OI the obstacles near each 5 m cell.
const SC=2,SW=ceil(F.W/SC)+1,SR=ceil(F.H/SC)+1,SEE=new Int16Array(SW*SR),OH=new Int32Array(GC*GR+1),OI=[],SOLID=[] // SOLID: MESAS, then the loose cover (kind 5: only men walk round it)
// places to take cover, all round everything solid: position, unit vector to the thing, whether it can be fired over, its structure
export const SPOT={n:0,x:[],y:[],nx:[],ny:[],low:[],w:[],m:[],ok:[],head:null,item:null}
const PC=8,PW=ceil(F.W/PC),PH=ceil(F.H/PC)
const HUG=k=>k===0?1.7:k===5?.7:1.2
function regrid(){
 blocked.fill(0);SEE.fill(0);const lists=Array.from({length:GC*GR},()=>[])
 SOLID.length=0;SOLID.push(...MESAS,...COVER.map(([x,y])=>[x,y,1.5,5,-1]))
 SOLID.forEach(([mx,my,r,kind,w],q)=>{
  const R=r+11,i0=max(0,floor((mx-R+F.W/2)/CELL)),i1=min(GC-1,floor((mx+R+F.W/2)/CELL)),j0=max(0,floor((my-R+F.H/2)/CELL)),j1=min(GR-1,floor((my+R+F.H/2)/CELL))
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=hypot(-F.W/2+(i+.5)*CELL-mx,-F.H/2+(j+.5)*CELL-my);if(d<r+4&&kind<5)blocked[j*GC+i]=1;if(d<R)lists[j*GC+i].push(q)}
  if(kind>=4)return
  const a0=max(0,floor((mx-r+F.W/2)/SC)),a1=min(SW-1,ceil((mx+r+F.W/2)/SC)),b0=max(0,floor((my-r+F.H/2)/SC)),b1=min(SR-1,ceil((my+r+F.H/2)/SC))
  for(let j=b0;j<=b1;j++)for(let i=a0;i<=a1;i++)if(hypot(-F.W/2+(i+.5)*SC-mx,-F.H/2+(j+.5)*SC-my)<r)SEE[j*SW+i]=w>=0?w+1:-1
 })
 // pockets nobody can walk into or out of count as solid: keep only the largest open area
 const lab=new Int16Array(GC*GR);let best=0,most=0,n=0;for(let k=0;k<GC*GR;k++){if(blocked[k]||lab[k])continue;n++;let size=0;const st=[k];lab[k]=n;while(st.length){const q=st.pop(),i=q%GC,j=floor(q/GC);size++
   if(i>0&&!blocked[q-1]&&!lab[q-1]){lab[q-1]=n;st.push(q-1)}if(i<GC-1&&!blocked[q+1]&&!lab[q+1]){lab[q+1]=n;st.push(q+1)}if(j>0&&!blocked[q-GC]&&!lab[q-GC]){lab[q-GC]=n;st.push(q-GC)}if(j<GR-1&&!blocked[q+GC]&&!lab[q+GC]){lab[q+GC]=n;st.push(q+GC)}}if(size>most){most=size;best=n}}
 for(let k=0;k<GC*GR;k++)if(lab[k]!==best)blocked[k]=1
 OI.length=0;for(let k=0;k<GC*GR;k++){OH[k]=OI.length;OI.push(...lists[k])}OH[GC*GR]=OI.length
}
const cellOf=(x,y)=>clamp(floor((y+F.H/2)/CELL),0,GR-1)*GC+clamp(floor((x+F.W/2)/CELL),0,GC-1)
// can someone walk here, and get here from the rest of the field?
export const walkable=(x,y)=>abs(x)<F.W/2-4&&abs(y)<F.H/2-6&&!blocked[cellOf(x,y)]
// what stops a shot between two points: 0 nothing, -1 rock, otherwise a structure's id + 1
export function wall(ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,n=ceil(sqrt(dx*dx+dy*dy)/SC);if(n<2)return 0
 const sx=dx/n/SC,sy=dy/n/SC;let x=(ax+F.W/2)/SC,y=(ay+F.H/2)/SC
 for(let i=1;i<n;i++){x+=sx;y+=sy;const v=SEE[(y|0)*SW+(x|0)];if(v)return v}
 return 0
}
export const sight=(ax,ay,bx,by)=>wall(ax,ay,bx,by)===0
// move a point out of anything solid, away from fuel, and off the beacon
export function openSpot(x,y,pad=2.5,fuel=true){
 for(let k=0;k<5;k++){let moved=false
  const c=cellOf(x,y);for(let q=OH[c];q<OH[c+1];q++){const [mx,my,r]=SOLID[OI[q]],ox=x-mx,oy=y-my,d=hypot(ox,oy)||.01,l=r+pad;if(d<l){x=mx+ox/d*l;y=my+oy/d*l;moved=true}}
  if(fuel)for(const [fx,fy,R] of FUEL){const ox=x-fx,oy=y-fy,d=hypot(ox,oy)||.01;if(d<R){x=fx+ox/d*(R+.5);y=fy+oy/d*(R+.5);moved=true}}
  const b=BASES[1],ox=x-b.x,oy=y-b.y,d=hypot(ox,oy)||.01;if(d<.5)x=b.x-F.BASE_R-pad-1.2;else if(d<F.BASE_R+pad+1){x=b.x+ox/d*(F.BASE_R+pad+1.2);y=b.y+oy/d*(F.BASE_R+pad+1.2);moved=true}
  x=clamp(x,-F.W/2+5,F.W/2-5);y=clamp(y,-F.H/2+5,F.H/2-5);if(!moved)break}
 return [x,y]
}
export const FUEL=[]
function spotIndex(){
 const P=SPOT,lists=Array.from({length:PW*PH},()=>[]);for(let i=0;i<P.n;i++)if(P.ok[i])lists[clamp(floor((P.y[i]+F.H/2)/PC),0,PH-1)*PW+clamp(floor((P.x[i]+F.W/2)/PC),0,PW-1)].push(i)
 P.head=new Int32Array(PW*PH+1);const it=[];lists.forEach((l,k)=>{P.head[k]=it.length;it.push(...l)});P.head[PW*PH]=it.length;P.item=Int32Array.from(it)
}
export function eachSpot(x,y,r,f){
 const i0=clamp(floor((x-r+F.W/2)/PC),0,PW-1),i1=clamp(floor((x+r+F.W/2)/PC),0,PW-1),j0=clamp(floor((y-r+F.H/2)/PC),0,PH-1),j1=clamp(floor((y+r+F.H/2)/PC),0,PH-1),{head,item}=SPOT
 for(let j=j0;j<=j1;j++)for(let k=head[j*PW+i0];k<head[j*PW+i1+1];k++)f(item[k])
}
const free=(x,y,skip)=>{if(abs(x)>F.W/2-3||abs(y)>F.H/2-3||hypot(x-BASES[1].x,y)<F.BASE_R+1.5)return false;const c=cellOf(x,y);for(let q=OH[c];q<OH[c+1];q++){const i=OI[q];if(i===skip)continue;const m=SOLID[i];if(hypot(x-m[0],y-m[1])<m[2]+HUG(m[3]))return false}return true}
function makeSpots(){
 const P=SPOT;for(const k of ['x','y','nx','ny','low','w','m','ok'])P[k].length=0
 const ring=(cx,cy,r,low,w,m,n,a0)=>{for(let i=0;i<n;i++){const a=a0+i/n*6.283,c=cos(a),s=sin(a),x=cx+c*r,y=cy+s*r;P.x.push(x);P.y.push(y);P.nx.push(-c);P.ny.push(-s);P.low.push(low);P.w.push(w);P.m.push(m);P.ok.push(free(x,y,m)?1:0)}}
 MESAS.forEach(([x,y,r,kind,w],m)=>ring(x,y,r+HUG(kind)+.25,kind===4?1:0,w,m,max(5,round(r*2)),m*1.7))
 COVER.forEach(([x,y],i)=>ring(x,y,2.5,1,-1,MESAS.length+i,4,i*2.3))
 P.n=P.x.length;spotIndex()
}
const nearRoad=(R,x,y,w)=>{for(let i=1;i<R.length;i++){const [ax,ay]=R[i-1],[bx,by]=R[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);if(hypot(x-ax-dx*t,y-ay-dy*t)<w)return true}return false}
const XM=floor(F.W/2)-6,YM=floor(F.H/2)-6
// switch the field: obstacles, the routing grid and the cover rocks (the same every time for a given layout)
export function useLayout(k=0){
 k=LAYOUTS[k]?k:0;if(k===current&&!torn)return k;current=k;torn=false;const L=LAYOUTS[k]
 MESAS.length=0;MESAS.push(...L.mesas.map(m=>[...m]))
 FUEL.length=0;for(const [kind,x,y] of L.place.build){const R=KIND[kind].fuel;if(R>=8)FUEL.push([x,L.flip?-y:y,R*.8])}
 COVER.length=0;const q={seed:977+k%3*131}
 for(let i=0;i<500&&COVER.length<64;i++){const x=round((rnd(q)-.5)*236),y=round((rnd(q)-.5)*136)*(L.flip?-1:1)
  if(MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+5)||hypot(x-BASES[1].x,y)<F.BASE_R+6||x<-98||L.place.roads.some(R=>nearRoad(R,x,L.flip?-y:y,6))||COVER.some(([a,b])=>hypot(a-x,b-y)<9))continue;COVER.push([x,y])}
 regrid();makeSpots();return k
}
export const layout=()=>current
useLayout(0)
// a defence plan is one [x, y, stance] per cohort; anything missing or out of bounds is put right
export function fixPlan(plan,lay){
 if(lay!=null)useLayout(lay)
 return DEFAULT_PLAN.map((_,i)=>{
  const p=Array.isArray(plan)&&Array.isArray(plan[i])?plan[i]:DEFAULT_PLAN[i]
  let x=clamp(round(+p[0])||0,F.ZONE,XM),y=clamp(round(+p[1])||0,-YM,YM);const st=clamp(round(+p[2])||0,0,2)
  const ok=(x,y)=>x>=F.ZONE&&x<=XM&&abs(y)<=YM&&!MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+4.5)&&hypot(x-BASES[1].x,y-BASES[1].y)>=F.BASE_R+6
  if(!ok(x,y)){let bd=1e9,bx=DEFAULT_PLAN[i][0],by=DEFAULT_PLAN[i][1];for(let a=F.ZONE;a<=XM;a++)for(let b=-YM;b<=YM;b++){const d=hypot(a-x,b-y);if(d<bd&&ok(a,b)){bd=d;bx=a;by=b}}x=bx;y=by}
  return [x,y,st]})
}
// is the way clear? With no padding this is a line of sight, which passes over low things
export function clear(ax,ay,bx,by,pad=0){
 for(const [cx,cy,r0,kind] of MESAS){if(!pad&&kind===4)continue;const r=r0+pad,dx=bx-ax,dy=by-ay,fx=ax-cx,fy=ay-cy,a=dx*dx+dy*dy;if(a<1e-6)continue
  const h=r+abs(dx),v=r+abs(dy);if(abs(fx)>h||abs(fy)>v)continue
  const t=clamp(-(fx*dx+fy*dy)/a,0,1),px=fx+dx*t,py=fy+dy*t;if(px*px+py*py<r*r)return false}
 return true
}
// A* on 5 m cells, then pulled straight. extra: an optional price on cells, so fire teams choose streets of their own
const N0=GC*GR,G=new Float32Array(N0),FROM=new Int32Array(N0),SHUT=new Uint8Array(N0),HF=new Float64Array(N0*8),HN=new Int32Array(N0*8)
export const PRICE=new Float32Array(N0)
export function price(x,y,v,r=0){const i0=floor((x+F.W/2)/CELL),j0=floor((y+F.H/2)/CELL);for(let j=j0-r;j<=j0+r;j++)for(let i=i0-r;i<=i0+r;i++)if(i>=0&&j>=0&&i<GC&&j<GR)PRICE[j*GC+i]=max(PRICE[j*GC+i],v)}
export function route(ax,ay,bx,by,extra=null){
 if(clear(ax,ay,bx,by,3.5))return [[bx,by]]
 // the nearest open cell, and one he can walk straight to if there is one
 const free=(x,y)=>{const i=clamp(floor((x+F.W/2)/CELL),0,GC-1),j=clamp(floor((y+F.H/2)/CELL),0,GR-1);if(!blocked[j*GC+i])return j*GC+i
  let bn=-1,bd=1e9;for(let r=1;r<6;r++){for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(max(abs(di),abs(dj))!==r)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GC||b>=GR||blocked[b*GC+a])continue;const px=-F.W/2+(a+.5)*CELL,py=-F.H/2+(b+.5)*CELL,d=hypot(px-x,py-y)+(clear(x,y,px,py,.6)?0:14);if(d<bd){bd=d;bn=b*GC+a}}if(bn>=0&&bd<r*CELL+2)break}
  return bn<0?j*GC+i:bn}
 const from0=free(ax,ay),goal=free(bx,by),ti=goal%GC,tj=floor(goal/GC);G.fill(1e9);FROM.fill(-1);SHUT.fill(0);let hn=0
 const push=(f,n)=>{let k=hn++;while(k>0){const p=(k-1)>>1;if(HF[p]<=f)break;HF[k]=HF[p];HN[k]=HN[p];k=p}HF[k]=f;HN[k]=n}
 const pop=()=>{const r=HN[0],f=HF[--hn],n=HN[hn];let k=0;for(;;){let q=2*k+1;if(q>=hn)break;if(q+1<hn&&HF[q+1]<HF[q])q++;if(HF[q]>=f)break;HF[k]=HF[q];HN[k]=HN[q];k=q}HF[k]=f;HN[k]=n;return r}
 G[from0]=0;push(0,from0)
 while(hn){
  const n=pop();if(SHUT[n])continue;SHUT[n]=1;if(n===goal)break
  const i=n%GC,j=floor(n/GC)
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GC||b>=GR)continue
   const m=b*GC+a;if(blocked[m]||SHUT[m]||(di&&dj&&(blocked[j*GC+a]||blocked[b*GC+i])))continue
   const c=G[n]+(di&&dj?1.414:1)+(extra?extra[m]:0);if(c<G[m]){G[m]=c;FROM[m]=n;push(c+sqrt((a-ti)*(a-ti)+(b-tj)*(b-tj)),m)}}
 }
 let pts=[[bx,by]],n=goal;if(FROM[n]<0&&n!==from0)return [[bx,by]]
 while(n>=0){pts.push([-F.W/2+(n%GC+.5)*CELL,-F.H/2+(floor(n/GC)+.5)*CELL]);n=FROM[n]}
 pts.push([ax,ay]);pts.reverse()
 const out=[];let k=0
 while(k<pts.length-1){let m=min(pts.length-1,extra?k+6:1e9);while(m>k+1&&!clear(pts[k][0],pts[k][1],pts[m][0],pts[m][1],3.5))m--;out.push(pts[m]);k=m}
 return out
}
export function createBattle({seed=1,plan=DEFAULT_PLAN,auto=false,layout=0,att=ATT_V,def=DEF_V}={}){
 layout=useLayout(layout);plan=fixPlan(plan);att=fixPicks(att,ATT_V);def=fixPicks(def,DEF_V);const R=rosters(att,def)
 const s={seed:seed>>>0||1,tick:0,time:0,units:[],cohorts:[],teams:[],shots:[],events:[],smokes:[],auto,result:null,plan,layout,att,def,sally:-99,barkT:-9,rq:0,torn:0,hot:[-1,-1],gen:null,
  // how often things happened, for the tests and the tuning
  tally:{dive:0,prone:0,throw:0,down:0,drag:0,saved:0,flank:0,smoke:0,bound:0,back:0,scoot:0,bark:0},taken:new Uint8Array(SPOT.n),
  bases:BASES.map((b,t)=>({...b,team:t,hp:t?F.BASE_HP:0,maxHp:F.BASE_HP,cool:0,flash:9})),count:[0,0],start:[0,0]}
 // the structures standing on the field: the same order as place.build
 s.works=LAYOUTS[layout].place.build.map(([k,x,y,rot],id)=>({id,k,x,y:y*(LAYOUTS[layout].flip?-1:1),rot,hp:KIND[k].hp,max:KIND[k].hp,alive:true,dead:0,kx:0,ky:0,kp:1}))
 for(const team of [0,1])R[team].forEach(([name,kind,count],i)=>{
  const [x,y,stance]=team?plan[i]:[START[i][0],START[i][1],0]
  const c={id:s.cohorts.length,team,name,idx:i,x,y,mx:x,my:y,gx:x,gy:y,path:[],order:'hold',face:team?PI:0,units:[],teams:[],n0:0,alive:0,broken:false,threat:1e9,tx:0,ty:0,chase:-1,arrived:true,hp:1,
   stance,trig:false,kind,value:0,hx:x,hy:y,flankT:-99,smokeT:-99,shiftT:-99,backT:-99,since:0,turnK:0}
  for(let j=0;j<count;j++){
   const type=kind,T=TYPES[type],u={id:s.units.length,team,type,c:c.id,tm:0,x,y,px:x,py:y,vx:0,vy:0,h:c.face,turret:c.face,hp:T.hp,max:T.hp,cool:rnd(s)*T.fire,target:-1,alive:true,dead:0,
    phase:rnd(s),walk:0,kick:9,flash:9,cover:false,cp:-1,wob:rnd(s)*6.28,kx:0,ky:0,kp:0,shield:0,jam:0,spot:0,mark:0,rep:0,act:'',actT:0,
    // where he is going, how fast, and what he is busy with
    tx:x,ty:y,v:1,wx:0,wy:0,ox:0,oy:0,fx:0,fy:0,look:9,sup:0,dodge:0,dx:0,dy:0,low:0,nades:2,aid:-1,by:-1,aidT:0,stuck:0,lx:x,ly:y,slip:0,rp:null,rpT:0,tw:-1,shots:0,busy:0}
   s.units.push(u);c.units.push(u.id)}
  c.n0=c.alive=c.units.length;s.cohorts.push(c);teamsFor(s,c)
 })
 s.count=[0,1].map(t=>s.units.filter(u=>u.team===t).length);s.start=[...s.count]
 bucket(s);return s
}
// Orders take whole squads; the fire teams and vehicles work out how (brain.mjs)
export function order(s,cid,kind,x,y,chase=-1){
 const c=s.cohorts[cid];if(!c||!c.alive||(x!=null&&!(isFinite(x)&&isFinite(y))))return
 const stay=kind==='hold'&&x==null
 c.order=kind;c.chase=chase;c.arrived=false;c.since=s.time
 if(kind==='retreat'&&x==null){const b=s.bases[c.team];x=b.x+(c.team?-8:6);y=clamp(c.my*.5,-36,36)}
 if(stay){x=c.mx;y=c.my}
 c.gx=clamp(x,-F.W/2+4,F.W/2-4);c.gy=clamp(y,-F.H/2+4,F.H/2-4)
 // flyers go straight there; everything else goes round the rock
 c.path=stay?[]:TYPES[c.kind].air?[[c.gx,c.gy]]:route(c.mx,c.my,c.gx,c.gy)
 sendTeams(s,c,stay)
 s.events.push({type:'order',c:cid,kind,x:c.gx,y:c.gy})
}
// who is where: one linked list of units per 8 m cell and side
const GS=8,GX=ceil(F.W/GS),GY=ceil(F.H/GS),HEAD=[new Int16Array(GX*GY),new Int16Array(GX*GY)],NEXT=new Int16Array(512)
function bucket(s){
 HEAD[0].fill(-1);HEAD[1].fill(-1);const U=s.units
 for(let i=U.length-1;i>=0;i--){const u=U[i];if(!u.alive)continue;const k=clamp((u.y+F.H/2)/GS|0,0,GY-1)*GX+clamp((u.x+F.W/2)/GS|0,0,GX-1),H=HEAD[u.team];NEXT[i]=H[k];H[k]=i}
}
// everyone alive in the cells within r of a point, of one side or (team -1) both. Callers check the distance
export function near(s,x,y,r,f,team=-1){
 const i0=clamp((x-r+F.W/2)/GS|0,0,GX-1),i1=clamp((x+r+F.W/2)/GS|0,0,GX-1),j0=clamp((y-r+F.H/2)/GS|0,0,GY-1),j1=clamp((y+r+F.H/2)/GS|0,0,GY-1),U=s.units
 for(let t=team<0?0:team;t<(team<0?2:team+1);t++){const H=HEAD[t];for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)for(let n=H[j*GX+i];n>=0;n=NEXT[n]){const u=U[n];if(u.alive)f(u)}}
}
export function step(s){
 s.events.length=0;if(s.result)return s
 const dt=F.DT;s.tick++;s.time+=dt
 bucket(s)
 if(s.tick%15===2)auras(s)
 think(s,dt)
 for(const u of s.units){
  if(!u.alive){u.dead+=dt;continue}
  u.kick+=dt;u.flash+=dt;u.px=u.x;u.py=u.y;if(u.act)u.actT+=dt;if(u.sup>0)u.sup=max(0,u.sup-dt*.38)
  if(u.act==='down'){settle(s,u,dt);continue}
  if((s.tick+u.id)%9===0)acquire(s,u)
  move(s,u,dt);if(!u.busy)shoot(s,u,dt)
 }
 {const L=s.shots;let k=0;for(let i=0;i<L.length;i++){const b=L[i];b.t+=dt;if(b.splash&&!b.warn&&b.T-b.t<.75){b.warn=1;warn(s,b)}if(b.t>=b.T)land(s,b);else L[k++]=b}L.length=k}
 if(s.smokes.length){for(const m of s.smokes)m.t+=dt;if(s.smokes[0].t>=s.smokes[0].T)s.smokes.shift()}
 for(const w of s.works)if(!w.alive)w.dead+=dt
 baseStep(s,s.bases[1],dt)
 if(s.tick%15===0){
  // the wounded don't count: a side whose last men are down has lost
  let a=0,b=0;for(const u of s.units)if(u.alive&&u.act!=='down'){if(u.team)b++;else a++}s.count=[a,b]
  const why=s.bases[1].hp<=0?[0,'beacon']:!b?[0,'wiped']:!a?[1,'wiped']:s.tick>=F.TIME*F.HZ?[1,'time']:null
  if(why){s.result={win:why[0],why:why[1],time:round(s.time),left:[a,b]};s.events.push({type:'result',result:s.result})}
 }
 return s
}
// twice a second, support vehicles touch the squads around them: shields, jamming, spotting, repairs
function auras(s){
 for(const u of s.units){if(!u.alive)continue;const a=TYPES[u.type].aura;if(!a)continue
  near(s,u.x,u.y,AURA_R+8,e=>{const d=hypot(e.x-u.x,e.y-u.y)
   if(a==='jam'){if(d<AURA_R+8)e.jam=s.time+.7}
   else if(d<AURA_R){
    if(a==='shield')e.shield=s.time+.7;else if(a==='spot')e.spot=s.time+.7
    else if(a==='repair'&&e.hp<e.max&&e.rep<s.time&&e.act!=='down'){e.rep=s.time+.4;e.hp=min(e.max,e.hp+(TYPES[e.type].marine?.7:1.9))}}},a==='jam'?1-u.team:u.team)}
}
// smoke between two points: shots through it mostly miss
export function smoky(s,ax,ay,bx,by){
 for(const m of s.smokes){if(m.t<.8)continue;const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1,t=clamp(((m.x-ax)*dx+(m.y-ay)*dy)/l,0,1),px=ax+dx*t-m.x,py=ay+dy*t-m.y;if(px*px+py*py<m.r*m.r*.7)return true}
 return false
}
// is he behind something solid as seen from there? Cover only counts on the side away from the enemy, so a flank undoes it
export function covered(u,x,y){
 if(!u.cover||u.cp<0)return false;const dx=x-u.x,dy=y-u.y,d=sqrt(dx*dx+dy*dy)||1;return (dx*SPOT.nx[u.cp]+dy*SPOT.ny[u.cp])/d>.18
}
const harmless=E=>E.type==='Artillery'||E.aura||E.siege||E.lob
let _s,_u,_T,_best,_bs,_reach,_claw,_smoke
function weigh(e){
 if(e.act==='down')return
 const u=_u,T=_T,dx=e.x-u.x,dy=e.y-u.y,d2=dx*dx+dy*dy;if(d2>_reach*_reach)return
 const E=TYPES[e.type];if(_claw&&E.air)return
 const d=sqrt(d2)
 // small guns look for soft targets, big guns for something worth the shell, claws for whatever can't hit back
 let sc=d/_reach+.55*e.hp/e.max-(e.id===u.target?.22:0)+(T.marine||T.fine?(E.marine||E.air?-.12:.1):(E.marine&&!T.splash?.16:0))-(e.mark>_s.time?.2:0)
 if(_claw)sc+=E.marine?.25:harmless(E)?-.5:0
 if(sc>=_bs)return
 if(e.cover&&covered(e,u.x,u.y))sc+=T.lob?.05:.2
 if(_smoke&&smoky(_s,u.x,u.y,e.x,e.y))sc+=.5
 if(sc<_bs&&(T.lob||T.air||E.air||sight(u.x,u.y,e.x,e.y))){_bs=sc;_best=e}
}
function acquire(s,u){
 const T=TYPES[u.type],eb=s.bases[1-u.team],bd=eb.hp>0?hypot(eb.x-u.x,eb.y-u.y):1e9
 u.tw=-1
 if(T.siege&&bd<T.range+F.BASE_R){u.target=-2;return}
 _s=s;_u=u;_T=T;_best=null;_bs=1e9;_claw=T.tool==='claw';_reach=_claw?30:T.range;_smoke=s.smokes.length>0
 near(s,u.x,u.y,_reach,weigh,1-u.team);const best=_best
 // fuel with the enemy standing round it is the best target there is
 const hot=s.hot[u.team];if(hot>=0&&!_claw&&!T.aura){const w=s.works[hot],d=hypot(w.x-u.x,w.y-u.y);if(w.alive&&d<T.range+4&&d>KIND[w.k].fuel+3&&(T.lob||T.air||[0,hot+1].includes(wall(u.x,u.y,w.x,w.y)))){u.target=-3;u.tw=hot;return}}
 // a big gun with nobody in the open brings down what they are hiding behind
 if(T.dmg>=7&&!_claw&&!T.air){
  if(best&&best.cover&&best.cp>=0&&covered(best,u.x,u.y)){const w=SPOT.w[best.cp];if(w>=0&&s.works[w].alive&&(u.id+u.shots)%3<2){u.target=-3;u.tw=w;return}}
  if(!best){let n=0,w=-1;near(s,u.x,u.y,T.range,e=>{if(n<6&&e.act!=='down'&&hypot(e.x-u.x,e.y-u.y)<T.range){n++;const q=wall(u.x,u.y,e.x,e.y);if(q>0&&hypot(s.works[q-1].x-e.x,s.works[q-1].y-e.y)<17)w=q-1}},1-u.team);if(w>=0&&s.works[w].alive){u.target=-3;u.tw=w;return}}
 }
 u.target=best?best.id:bd<T.range+F.BASE_R?-2:-1
}
// --- moving. Ten times a second each unit works out a velocity: towards where it is going, round its neighbours and the walls
let _wx,_wy,_brake,_sp
function shove(o){
 const u=_u,T=_T;if(o===u)return;const O=TYPES[o.type];if(!O.air!==!T.air)return
 const ox=u.x-o.x,oy=u.y-o.y,q2=ox*ox+oy*oy,mm=T.marine&&O.marine,lim=T.r+O.r+(mm?1.2:T.marine||O.marine?1.3:2.6)
 if(!T.marine&&!T.air&&O.marine&&o.team===u.team){ // nobody drives over his own infantry: wait for them to clear, and go round a man who is down
  const f=-(ox*_wx+oy*_wy);if(f>0&&q2<(lim+2.5)**2){const q=sqrt(q2)||.01;if(f/q>_sp*.45)_brake=min(_brake,max(.12,(q-lim+.6)/3))}}
 if(q2>=lim*lim)return
 const q=sqrt(q2)||.01,k=(lim-q)/q*(T.marine&&!O.marine?9:!T.marine&&O.marine?(o.act==='down'?9:2.5):4);_wx+=ox*k;_wy+=oy*k
}
function steer(s,u,T){
 let gx=u.tx,gy=u.ty
 if(u.rp){if(s.time>u.rpT||!u.rp.length)u.rp=null;else{[gx,gy]=u.rp[0];if(hypot(gx-u.x,gy-u.y)<2.5){u.rp.shift();if(!u.rp.length)u.rp=null}}}
 const dx=gx-u.x,dy=gy-u.y,d=sqrt(dx*dx+dy*dy)||1,sp=T.speed*u.v
 const v=d<.35?0:min(sp,d*(T.marine?3:2));_wx=dx/d*v;_wy=dy/d*v;_u=u;_T=T;_brake=1;_sp=v
 near(s,u.x,u.y,T.marine?6:9.5,shove)
 _wx*=_brake;_wy*=_brake
 if(!T.air){const c=cellOf(u.x,u.y);for(let k=OH[c];k<OH[c+1];k++){const m=SOLID[OI[k]];if(m[3]===5&&!T.marine||m[3]===4&&u.slip>s.time)continue;const ox=u.x-m[0],oy=u.y-m[1],q=sqrt(ox*ox+oy*oy)||.01,lim=m[2]+T.r+(T.marine?m[3]===5?.3:1:3)
   if(q<lim&&v>.5){const nx=ox/q,ny=oy/q,into=-(nx*_wx+ny*_wy);if(into>-.2*sp){const side=(-ny*_wx+nx*_wy)>=0?1:-1,k2=(lim-q)/(T.marine?1.5:3)*sp;_wx+=nx*k2*.8-ny*side*k2*.9;_wy+=ny*k2*.8+nx*side*k2*.9}}}
  const b=s.bases[1],ox=u.x-b.x,oy=u.y-b.y,q=sqrt(ox*ox+oy*oy)||.01,lim=F.BASE_R+T.r+2;if(q<lim){const k=(lim-q)*max(sp,2)*.5;_wx+=ox/q*k;_wy+=oy/q*k}}
 const wl=sqrt(_wx*_wx+_wy*_wy),top=max(sp,T.speed*.45);if(wl>top){_wx*=top/wl;_wy*=top/wl}
 u.wx=_wx;u.wy=_wy
}
function settle(s,u,dt){ // a man who is down lies still, or slides along behind whoever is dragging him
 u.vx=u.vy=0;u.walk=0;u.cover=false;if(u.by>=0){const m=s.units[u.by];if(m.alive&&m.act==='drag'){const dx=u.x-m.x,dy=u.y-m.y,d=hypot(dx,dy)||1;if(d>1.5){u.x=m.x+dx/d*1.5;u.y=m.y+dy/d*1.5}u.h=atan2(m.y-u.y,m.x-u.x)}}}
function move(s,u,dt){
 const T=TYPES[u.type]
 if(u.dodge>0){u.dodge-=dt;u.wx=u.dx*9.5;u.wy=u.dy*9.5}
 else if((s.tick+u.id)%3===0)steer(s,u,T)
 const a=min(1,dt*(u.dodge>0?16:T.marine?8:T.air?2.6:4));u.vx+=(u.wx-u.vx)*a;u.vy+=(u.wy-u.vy)*a
 u.x=clamp(u.x+u.vx*dt,-F.W/2+2,F.W/2-2);u.y=clamp(u.y+u.vy*dt,-F.H/2+2,F.H/2-2)
 if(!T.air){const c=cellOf(u.x,u.y);for(let k=OH[c];k<OH[c+1];k++){const m=SOLID[OI[k]];if(m[3]===5&&!T.marine||m[3]===4&&u.slip>s.time)continue;const ox=u.x-m[0],oy=u.y-m[1],lim=m[2]+(T.marine?HUG(m[3]):T.r+.8),q2=ox*ox+oy*oy;if(q2<lim*lim){const q=sqrt(q2)||.01;u.x=m[0]+ox/q*lim;u.y=m[1]+oy/q*lim}}}
 const spd=sqrt(u.vx*u.vx+u.vy*u.vy)
 // which way he faces: along his path, or what he is watching; a man dragging a mate walks backwards; an armoured vehicle keeps its front to the enemy, reversing if it must
 let want=u.look<9?u.look:u.h
 if(u.act==='drag')want=atan2(-u.vy,-u.vx)
 else if(spd>(T.marine?.7:1.2)){want=atan2(u.vy,u.vx);if(!T.marine&&!T.air&&u.look<9&&cos(want-u.look)<-.25)want+=PI}
 const tr=T.marine?7:T.air?3:2.2;let e=wrap(want-u.h);u.h+=clamp(e,-tr*dt,tr*dt)
 u.walk+=(min(1,spd/T.speed)-u.walk)*min(1,dt*8);u.phase+=spd*dt/(T.stride||4.6*T.scale)
 u.cover=u.cp>=0&&!u.act&&spd<2&&(u.x-SPOT.x[u.cp])**2+(u.y-SPOT.y[u.cp])**2<2.6
}
function shoot(s,u,dt){
 const T=TYPES[u.type];u.cool-=dt
 let ax,ay,tg=null
 if(u.target>=0){tg=s.units[u.target];if(!tg.alive||tg.act==='down'){u.target=-1;return}ax=tg.x;ay=tg.y}
 else if(u.target===-2){const b=s.bases[1-u.team];ax=b.x;ay=b.y}
 else if(u.target===-3){const w=s.works[u.tw];if(!w||!w.alive){u.target=-1;u.tw=-1;return}ax=w.x;ay=w.y}
 else{u.turret+=clamp(wrap((u.look<9&&u.walk<.3?u.look:u.h)-u.turret),-2*dt,2*dt);return}
 const d=hypot(ax-u.x,ay-u.y),err=wrap(atan2(ay-u.y,ax-u.x)-u.turret)
 u.turret+=clamp(err,-3.2*dt,3.2*dt)
 const spd=sqrt(u.vx*u.vx+u.vy*u.vy)
 // a man running flat out doesn't shoot: his mates do
 if(u.cool>0||abs(err)>.14||T.marine&&spd>3.6||d>(T.tool==='claw'&&tg?T.range+TYPES[tg.type].r:T.range+F.BASE_R+2))return
 u.cool=T.fire*(.92+.16*rnd(s))*(T.marine&&u.sup>.5?1.5:1);u.kick=0;u.shots++
 if(u.target===-3){const k=max(.2,1-3.5/d),x=u.x+(ax-u.x)*k,y=u.y+(ay-u.y)*k
  s.shots.push({x0:u.x,y0:u.y,x1:x,y1:y,t:0,T:max(.05,d/(T.lob?36:T.tool==='rail'?170:F.SHOT_V)),dmg:T.dmg,splash:T.splash||0,lob:T.lob,tool:T.tool||'',mark:false,to:-3,w:u.tw,hit:true,warn:0,team:u.team,by:u.id,k:T.scale})
 }else{
  let p=.86*(1-.42*(d/T.range)**2);const E=tg?TYPES[tg.type]:null
  if(tg){p*=1-.35*min(1,sqrt(tg.vx*tg.vx+tg.vy*tg.vy)/7);if(covered(tg,u.x,u.y))p*=T.lob?.85:SPOT.low[tg.cp]?F.COVER:F.COVER-.08;else if(tg.act==='prone')p*=.62;if(!T.marine&&!T.fine)p*=E.small||1;if(E.air&&(T.siege||T.lob))p*=.5}
  if(spd>1.5&&!T.air)p*=.8;if(T.marine&&u.sup>.3)p*=1-.5*min(1,u.sup)
  if(u.jam>s.time)p*=.67;if(u.spot>s.time)p=min(.95,p*1.25)
  if(s.smokes.length&&smoky(s,u.x,u.y,ax,ay))p*=.3
  const hit=!tg||rnd(s)<p,a=rnd(s)*6.283,m=hit?0:2.5+rnd(s)*4,time=d/(T.lob?36:T.tool==='rail'?170:F.SHOT_V)
  // shells are aimed at where he will be, and hurt whoever is there when they land
  const lead=tg&&T.splash?time*.7:0,x=ax+(lead?tg.vx*lead:0),y=ay+(lead?tg.vy*lead:0)
  s.shots.push({x0:u.x,y0:u.y,x1:x+cos(a)*m,y1:y+sin(a)*m,t:0,T:max(.03,time),dmg:T.dmg,splash:T.splash||0,lob:T.lob,tool:T.tool||'',mark:T.mark,to:tg?tg.id:-2,w:-1,hit,warn:0,team:u.team,by:u.id,k:T.scale})
 }
 s.events.push({type:'fire',x:u.x,y:u.y,k:T.scale,team:u.team,id:u.id,tool:T.tool||''})
}
// a thrown grenade or smoke canister, called by the brain when the arm comes over
export function lob(s,u,x,y,smoke=false){
 const d=hypot(x-u.x,y-u.y),a=rnd(s)*6.283,m=rnd(s)*1.6
 s.shots.push({x0:u.x,y0:u.y,x1:x+cos(a)*m,y1:y+sin(a)*m,t:0,T:max(.6,d/13),dmg:smoke?0:F.NADE,splash:smoke?0:3.4,lob:true,tool:'grenade',mark:false,to:-4,w:-1,hit:true,warn:0,team:u.team,by:u.id,k:.3,smoke})
 s.events.push({type:'fire',x:u.x,y:u.y,k:.2,team:u.team,id:u.id,tool:'grenade'})
}
// men who can hear it coming get out from under it
function warn(s,b){near(s,b.x1,b.y1,b.splash+3,e=>{if(!TYPES[e.type].marine||e.act&&e.act!=='prone'||e.dodge>0)return;const dx=e.x-b.x1,dy=e.y-b.y1;if(dx*dx+dy*dy<(b.splash+1.6)**2&&rnd(s)<F.DIVE)dive(s,e,dx,dy)},1-b.team)}
// kx, ky, kp: which way and how hard the killing blow threw him, for the view to fling the body or the wreck's parts
export function hurt(s,u,dmg,kx=0,ky=0,kp=.5){
 if(!u.alive)return;const T=TYPES[u.type];if(!u.team)dmg*=F.GRIT;if(u.shield>s.time)dmg*=.67;if(u.mark>s.time)dmg*=1.33;u.hp-=dmg;u.flash=0
 if(u.hp>0)return
 // a man hit by a rifle round may go down wounded instead; a mate can still save him
 if(T.marine&&u.act!=='down'&&kp<1.4&&dmg<14&&rnd(s)<F.WOUND){u.hp=6;setAct(u,'down');u.sup=0;u.dodge=0;u.target=-1;u.aid=-1;u.by=-1;u.aidT=0;freeSpot(s,u);s.tally.down++;return}
 u.alive=false;u.hp=0;u.dead=0;const kl=hypot(kx,ky)||1;u.kx=kx/kl;u.ky=ky/kl;u.kp=kp;freeSpot(s,u);s.events.push({type:'death',x:u.x,y:u.y,k:T.scale,team:u.team,id:u.id})
}
export function freeSpot(s,u){if(u.cp>=0){s.taken[u.cp]=0;u.cp=-1}u.cover=false}
let _b,_r2
function scare(e){if(!TYPES[e.type].marine)return;const dx=e.x-_b.x1,dy=e.y-_b.y1;if(dx*dx+dy*dy<_r2)e.sup=min(1.6,e.sup+(_b.splash?.55:_b.dmg>12?.4:_b.dmg>4?.14:.09)*(e.cover?.6:1))}
function land(s,b){
 if(b.smoke){s.smokes.push({x:b.x1,y:b.y1,r:7.5,t:0,T:13});if(s.smokes.length>8)s.smokes.shift();s.tally.smoke++;return}
 if(b.to===-2){const base=s.bases[1-b.team];if(base.hp>0){base.hp=max(0,base.hp-b.dmg);base.flash=0}s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,base:true});return}
 const kx=b.x1-b.x0,ky=b.y1-b.y0
 if(b.to>=0&&b.hit){const e=s.units[b.to],E=TYPES[e.type]
  if(!b.splash||hypot(e.x-b.x1,e.y-b.y1)<1.6+E.r){if(b.mark)e.mark=s.time+4
   // armour is thickest in front
   let dmg=b.dmg;if(!E.marine&&!E.air){const f=-(kx*cos(e.h)+ky*sin(e.h))/(hypot(kx,ky)||1);dmg*=f>.6?.85:f<-.5?1.4:1}else if(e.act==='prone'&&b.splash)dmg*=.6
   hurt(s,e,dmg,kx,ky,b.splash?2:b.dmg>=10?1.3:.5)}else b.to=-4}
 if(b.splash)near(s,b.x1,b.y1,b.splash+3,e=>{const E=TYPES[e.type];if(e.id!==b.to&&!E.air&&hypot(e.x-b.x1,e.y-b.y1)<b.splash+E.r*.5)hurt(s,e,b.dmg*(b.tool==='grenade'?1-.5*hypot(e.x-b.x1,e.y-b.y1)/b.splash:.34)*(e.act==='prone'?.55:1)*(covered(e,b.x1,b.y1)?.6:1),e.x-b.x1,e.y-b.y1,2.2)},1-b.team)
 _b=b;_r2=(b.splash?b.splash+2.5:3)**2;near(s,b.x1,b.y1,b.splash+3,scare,1-b.team)
 if(b.to===-3){if(s.works[b.w].alive)hurtWork(s,s.works[b.w],b.dmg*(b.splash?F.WRECK*1.5:F.WRECK),kx,ky)}
 else if(b.splash||!b.hit)hitWorks(s,b.x1,b.y1,b.splash||.8,b.dmg*(b.splash?F.WRECK:F.WRECK*.4),kx,ky)
 s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,splash:b.splash,hit:b.hit})
}
// A structure is worn down by blasts and stray shots. When it goes, its footprint turns to low rubble, the routes open up,
// and whoever was tucked in against it is caught by what comes down.
export function hurtWork(s,w,dmg,kx=0,ky=0,kp=1){
 if(!w.alive)return;w.hp-=dmg;if(w.hp>0)return
 const l=hypot(kx,ky)||1,P=SPOT;w.alive=false;w.hp=0;w.dead=0;w.kx=kx/l;w.ky=ky/l;w.kp=kp;torn=true;s.torn++
 const feet=[];MESAS.forEach((m,i)=>{if(m[4]===w.id){feet.push([m[0],m[1],m[2]]);m[2]*=.7;m[3]=4;for(let k=0;k<P.n;k++)if(P.m[k]===i){const R=m[2]+HUG(4)+.25;P.x[k]=m[0]-P.nx[k]*R;P.y[k]=m[1]-P.ny[k]*R;P.low[k]=1}}})
 regrid();spotIndex();for(let i=FUEL.length-1;i>=0;i--)if(hypot(FUEL[i][0]-w.x,FUEL[i][1]-w.y)<1)FUEL.splice(i,1)
 s.events.push({type:'collapse',id:w.id,k:w.k,x:w.x,y:w.y,kx:w.kx,ky:w.ky,fuel:KIND[w.k].fuel})
 if(!KIND[w.k].low)near(s,w.x,w.y,20,e=>{const E=TYPES[e.type];if(!E.marine)return;for(const [x,y,r] of feet)if(hypot(e.x-x,e.y-y)<r+2.4){e.sup=1.2;hurt(s,e,9,e.x-x,e.y-y,1.2);return}})
 const R=KIND[w.k].fuel;if(R){near(s,w.x,w.y,R+3,e=>{const d=hypot(e.x-w.x,e.y-w.y);if(d<R&&!TYPES[e.type].air)hurt(s,e,60*(1-d/R),e.x-w.x,e.y-w.y,2.4)});for(const o of s.works)if(o.alive&&o!==w&&hypot(o.x-w.x,o.y-w.y)<R+6)hurtWork(s,o,150,o.x-w.x,o.y-w.y,2)}
}
function hitWorks(s,x,y,r,dmg,kx,ky){
 const c=cellOf(x,y),hit=[];for(let k=OH[c];k<OH[c+1];k++){const m=SOLID[OI[k]],w=m[4];if(w>=0&&!hit.includes(w)&&s.works[w].alive&&(m[0]-x)**2+(m[1]-y)**2<(m[2]+r)**2)hit.push(w)}
 for(const w of hit)hurtWork(s,s.works[w],dmg,kx,ky)
}
// the beacon has one light gun
function baseStep(s,b,dt){
 b.flash+=dt;if(b.hp<=0)return;b.cool-=dt;if(b.cool>0)return
 let best=null,bd=32;near(s,b.x,b.y,32,e=>{if(e.act!=='down'){const d=hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;best=e}}},1-b.team)
 if(!best){b.cool=.2;return}
 b.cool=.8;const hit=rnd(s)<.7,a=rnd(s)*6.283,m=hit?0:3+rnd(s)*3
 s.shots.push({x0:b.x,y0:b.y,x1:best.x+cos(a)*m,y1:best.y+sin(a)*m,t:0,T:max(.05,bd/F.SHOT_V),dmg:10,splash:0,lob:false,tool:'',mark:false,to:best.id,w:-1,hit,warn:0,team:b.team,by:-1,k:1.3,high:true})
 s.events.push({type:'fire',x:b.x,y:b.y,k:1.3,team:b.team})
}
