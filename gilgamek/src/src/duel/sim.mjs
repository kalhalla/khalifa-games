import {PLACE,footprints} from './places.mjs'
import {FLEET,AURA_R,DEF_V,ATT_V,fixPicks} from './fleet.mjs'
// Mars Wars, link test: one territory, one battle. The defender's plan runs itself; the attacker gives orders.
// Adapted from Uruk Front's rules (../front/sim.mjs) for a small field: squads of marines and three squads of Mars Fleet vehicles a side.
// Pure data and maths, 30 steps a second. The same seed, plan and orders give the same battle.
// the field is 285 x 160 m, five times the area of the first one, so everyone moves faster and the clock is longer
export const F={W:285,H:160,HZ:30,DT:1/30,SHOT_V:70,BASE_R:6,BASE_HP:2150,MEK:.8,STRIDE:3.52,SPACING:9.5,HALT:.82,BREAK:.3,TIME:240,ZONE:20,HOME:36,PACE:1.42}
export const TYPES={
 // marines are small and hard for a big gun to hit, close together, and make the most of a rock
 marine:{hp:20,speed:6.6,range:21,dmg:2.6,fire:.55,r:.9,scale:.26,rank:1,gap:2.9,small:.6,stride:5,label:'Rifles',marine:true}}
for(const v of FLEET)TYPES[v.id]={...v,speed:v.speed*F.PACE,small:0,fine:v.small||v.air}
// team 0 attacks from the landing line; team 1 defends the beacon
export const BASES=[{x:-128,y:0,name:'Landing line'},{x:112,y:0,name:'Beacon'}]
// Obstacles are circles: [x, y, radius, kind]. Kind 0 cliff, 2 building, 4 low (stops movement, not shots).
// A battle is fought on one of three places (places.mjs) or its mirror image; the region of Mars decides which.
export const LAYOUTS=[0,1,2,3,4,5].map(k=>({name:PLACE[k%3].name,place:PLACE[k%3],flip:k>2,mesas:footprints(PLACE[k%3],k>2)}))
export const MESAS=[],COVER=[]
// Three rifle squads and three vehicle squads a side. The attacker's rifle squads are ten strong to the defender's eight,
// against cover, the beacon's gun and the clock.
export const RIFLES=[10,8]
export const rosters=(att,def)=>[att,def].map((v,t)=>[...['1st Rifles','2nd Rifles','3rd Rifles'].map(n=>[n,'marine',RIFLES[t]]),...v.map(i=>[FLEET[i].name,FLEET[i].id,FLEET[i].n])])
export const SQUADS=6
export const STANCES=['Hold','Counter','Hunt']
export const START=[[-108,-26],[-108,20],[-106,-4],[-124,-50],[-124,46],[-128,-2]]
export const DEFAULT_PLAN=[[70,-14,0],[66,12,0],[92,34,1],[92,-22,0],[98,18,0],[100,-46,0]]
const {sin,cos,atan2,hypot,min,max,abs,PI,sqrt,floor,ceil,round}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v))
const rnd=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const CELL=5,GC=F.W/CELL,GR=F.H/CELL,blocked=new Uint8Array(GC*GR)
let current=-1
const nearRoad=(R,x,y,w)=>{for(let i=1;i<R.length;i++){const [ax,ay]=R[i-1],[bx,by]=R[i],dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);if(hypot(x-ax-dx*t,y-ay-dy*t)<w)return true}return false}
const XM=floor(F.W/2)-6,YM=floor(F.H/2)-6
// switch the field: obstacles, the routing grid and the cover rocks (the same every time for a given layout)
export function useLayout(k=0){
 k=LAYOUTS[k]?k:0;if(k===current)return k;current=k;const L=LAYOUTS[k]
 MESAS.length=0;MESAS.push(...L.mesas)
 for(let j=0;j<GR;j++)for(let i=0;i<GC;i++){const x=-F.W/2+(i+.5)*CELL,y=-F.H/2+(j+.5)*CELL;blocked[j*GC+i]=MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+4)?1:0}
 COVER.length=0;const q={seed:977+k%3*131}
 for(let i=0;i<500&&COVER.length<64;i++){const x=round((rnd(q)-.5)*236),y=round((rnd(q)-.5)*136)*(L.flip?-1:1)
  if(MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+5)||hypot(x-BASES[1].x,y)<F.BASE_R+6||x<-98||L.place.roads.some(R=>nearRoad(R,x,L.flip?-y:y,6))||COVER.some(([a,b])=>hypot(a-x,b-y)<9))continue;COVER.push([x,y])}
 return k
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
  const t=clamp(-(fx*dx+fy*dy)/a,0,1),px=fx+dx*t,py=fy+dy*t;if(px*px+py*py<r*r)return false}
 return true
}
export function route(ax,ay,bx,by){
 if(clear(ax,ay,bx,by,3.5))return [[bx,by]]
 const cell=(x,y)=>[clamp(floor((x+F.W/2)/CELL),0,GC-1),clamp(floor((y+F.H/2)/CELL),0,GR-1)]
 const free=(i,j)=>{if(!blocked[j*GC+i])return [i,j];for(let r=1;r<5;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){const a=i+di,b=j+dj;if(a>=0&&b>=0&&a<GC&&b<GR&&!blocked[b*GC+a])return [a,b]}return [i,j]}
 const [si,sj]=free(...cell(ax,ay)),[ti,tj]=free(...cell(bx,by)),N=GC*GR,g=new Float32Array(N).fill(1e9),from=new Int32Array(N).fill(-1),open=[sj*GC+si],shut=new Uint8Array(N)
 g[open[0]]=0
 while(open.length){
  let bi=0,bf=1e9;for(let k=0;k<open.length;k++){const n=open[k],f=g[n]+hypot(n%GC-ti,floor(n/GC)-tj);if(f<bf){bf=f;bi=k}}
  const n=open.splice(bi,1)[0];if(shut[n])continue;shut[n]=1
  const i=n%GC,j=floor(n/GC);if(i===ti&&j===tj)break
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const a=i+di,b=j+dj;if(a<0||b<0||a>=GC||b>=GR)continue
   const m=b*GC+a;if(blocked[m]||shut[m]||(di&&dj&&(blocked[j*GC+a]||blocked[b*GC+i])))continue
   const c=g[n]+(di&&dj?1.414:1);if(c<g[m]){g[m]=c;from[m]=n;open.push(m)}}
 }
 let pts=[[bx,by]],n=tj*GC+ti;if(from[n]<0&&n!==sj*GC+si)return [[bx,by]]
 while(n>=0){pts.push([-F.W/2+(n%GC+.5)*CELL,-F.H/2+(floor(n/GC)+.5)*CELL]);n=from[n]}
 pts.push([ax,ay]);pts.reverse()
 const out=[];let k=0
 while(k<pts.length-1){let m=pts.length-1;while(m>k+1&&!clear(pts[k][0],pts[k][1],pts[m][0],pts[m][1],3.5))m--;out.push(pts[m]);k=m}
 return out
}
export function createBattle({seed=1,plan=DEFAULT_PLAN,auto=false,layout=0,att=ATT_V,def=DEF_V}={}){
 layout=useLayout(layout);plan=fixPlan(plan);att=fixPicks(att,ATT_V);def=fixPicks(def,DEF_V);const R=rosters(att,def)
 const s={seed:seed>>>0||1,tick:0,time:0,units:[],cohorts:[],shots:[],events:[],cover:[],auto,result:null,plan,layout,att,def,sally:-99,
  bases:BASES.map((b,t)=>({...b,team:t,hp:t?F.BASE_HP:0,maxHp:F.BASE_HP,cool:0,flash:9})),count:[0,0],start:[0,0]}
 s.cover=COVER.map(([x,y])=>({x,y,by:0}))
 for(const team of [0,1])R[team].forEach(([name,kind,count],i)=>{
  const [x,y,stance]=team?plan[i]:[START[i][0],START[i][1],0]
  const c={id:s.cohorts.length,team,name,idx:i,x,y,mx:x,my:y,gx:x,gy:y,path:[],order:'hold',face:team?PI:0,units:[],n0:0,alive:0,broken:false,threat:1e9,tx:0,ty:0,chase:-1,arrived:true,hp:1,
   stance,trig:false,kind}
  for(let j=0;j<count;j++){
   const type=kind,T=TYPES[type],u={id:s.units.length,team,type,c:c.id,x,y,px:x,py:y,vx:0,vy:0,h:c.face,turret:c.face,hp:T.hp,max:T.hp,cool:rnd(s)*T.fire,target:-1,alive:true,dead:0,
    phase:rnd(s),walk:0,kick:9,flash:9,sx:0,sy:0,cover:false,cp:-1,wob:rnd(s)*6.28,kx:0,ky:0,kp:0,shield:0,jam:0,spot:0,mark:0,rep:0}
   s.units.push(u);c.units.push(u.id)}
  c.n0=c.alive=c.units.length;s.cohorts.push(c);slots(s,c)
  for(const id of c.units){const u=s.units[id];u.x=u.px=c.x+u.sx;u.y=u.py=c.y+u.sy}
 })
 s.count=[0,1].map(t=>s.units.filter(u=>u.team===t).length);s.start=[...s.count]
 return s
}
// formation: heavies in front, lancers on the rear rank, damaged Meks rotated to the back
function slots(s,c){
 const us=c.units.map(i=>s.units[i]).filter(u=>u.alive);if(!us.length)return
 us.sort((a,b)=>((a.hp<a.max*.35)-(b.hp<b.max*.35))||TYPES[a.type].rank-TYPES[b.type].rank||a.id-b.id)
 const cols=max(1,ceil(sqrt(us.length*1.9))),rows=ceil(us.length/cols),ca=cos(c.face),sa=sin(c.face)
 const hold=c.order==='hold'&&c.arrived,gap=TYPES[c.kind].gap||F.SPACING
 us.forEach((u,k)=>{
  const r=floor(k/cols),inRow=min(cols,us.length-r*cols),q=k%cols
  const f=((rows-1)/2-r)*gap,l=(q-(inRow-1)/2)*gap
  u.sx=f*ca-l*sa;u.sy=f*sa+l*ca
  if(u.cp>=0){s.cover[u.cp].by=0;u.cp=-1}
 })
 if(hold&&!TYPES[c.kind].air)for(const u of us){
  let best=-1,bd=13;const x=c.x+u.sx,y=c.y+u.sy
  for(let i=0;i<s.cover.length;i++){const p=s.cover[i];if(p.by)continue;const d=hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=i}}
  if(best>=0){u.cp=best;s.cover[best].by=1;const p=s.cover[best];const off=TYPES[u.type].r+1.8;u.sx=p.x-ca*off-c.x;u.sy=p.y-sa*off-c.y}
 }
}
// flyers go straight there; everything else goes round the rock
const way=c=>TYPES[c.kind].air?[[c.gx,c.gy]]:route(c.x,c.y,c.gx,c.gy)
const sees=(A,B,ax,ay,bx,by)=>A.lob||A.air||(B&&B.air)||clear(ax,ay,bx,by)
export function order(s,cid,kind,x,y,chase=-1){
 const c=s.cohorts[cid];if(!c||!c.alive||(x!=null&&!(isFinite(x)&&isFinite(y))))return
 c.order=kind;c.chase=chase;c.arrived=false
 if(kind==='retreat'){const b=s.bases[c.team];x=b.x+(c.team?-8:6);y=clamp(c.y*.5,-36,36)}
 if(kind==='hold'&&x==null){x=c.x;y=c.y}
 c.gx=clamp(x,-F.W/2+4,F.W/2-4);c.gy=clamp(y,-F.H/2+4,F.H/2-4);c.path=way(c)
 s.events.push({type:'order',c:cid,kind,x:c.gx,y:c.gy})
}
const GS=26,GX=ceil(F.W/GS),GY=ceil(F.H/GS)
let grid=[]
function bucket(s){
 grid=Array.from({length:GX*GY},()=>[])
 for(const u of s.units)if(u.alive)grid[clamp(floor((u.y+F.H/2)/GS),0,GY-1)*GX+clamp(floor((u.x+F.W/2)/GS),0,GX-1)].push(u)
}
function near(x,y,r,f){
 const i0=clamp(floor((x-r+F.W/2)/GS),0,GX-1),i1=clamp(floor((x+r+F.W/2)/GS),0,GX-1),j0=clamp(floor((y-r+F.H/2)/GS),0,GY-1),j1=clamp(floor((y+r+F.H/2)/GS),0,GY-1)
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const g=grid[j*GX+i];for(let k=0;k<g.length;k++)f(g[k])}
}
export function step(s){
 s.events.length=0;if(s.result)return s
 const dt=F.DT;s.tick++;s.time+=dt
 bucket(s)
 if(s.tick%15===1)command(s)
 if(s.tick%15===2)auras(s)
 for(const c of s.cohorts)if(c.alive)cohortStep(s,c,dt)
 for(const u of s.units){
  if(!u.alive){u.dead+=dt;continue}
  u.kick+=dt;u.flash+=dt;u.px=u.x;u.py=u.y
  if((s.tick+u.id)%8===0)acquire(s,u)
  move(s,u,dt);shoot(s,u,dt)
 }
 for(let i=s.shots.length-1;i>=0;i--){const b=s.shots[i];b.t+=dt;if(b.t>=b.T){land(s,b);s.shots.splice(i,1)}}
 baseStep(s,s.bases[1],dt)
 if(s.tick%15===0){
  s.count=[0,0];for(const u of s.units)if(u.alive)s.count[u.team]++
  const why=s.bases[1].hp<=0?[0,'beacon']:!s.count[1]?[0,'wiped']:!s.count[0]?[1,'wiped']:s.tick>=F.TIME*F.HZ?[1,'time']:null
  if(why){s.result={win:why[0],why:why[1],time:round(s.time),left:[...s.count]};s.events.push({type:'result',result:s.result})}
 }
 return s
}
// twice a second, support vehicles touch the squads around them: shields, jamming, spotting, repairs
function auras(s){
 for(const u of s.units){if(!u.alive)continue;const a=TYPES[u.type].aura;if(!a)continue
  near(u.x,u.y,AURA_R+8,e=>{const d=hypot(e.x-u.x,e.y-u.y)
   if(a==='jam'){if(e.team!==u.team&&d<AURA_R+8)e.jam=s.time+.7}
   else if(e.team===u.team&&d<AURA_R){
    if(a==='shield')e.shield=s.time+.7;else if(a==='spot')e.spot=s.time+.7
    else if(a==='repair'&&e.hp<e.max&&e.rep<s.time){e.rep=s.time+.4;e.hp=min(e.max,e.hp+(TYPES[e.type].marine?.7:1.9))}}})}
}
function cohortStep(s,c,dt){
 const us=c.units,b=s.bases[c.team];let alive=0,hp=0,slow=99,cx=0,cy=0,lag=0
 for(const id of us){const u=s.units[id];if(!u.alive)continue;alive++;hp+=u.hp/u.max;slow=min(slow,TYPES[u.type].speed);cx+=u.x;cy+=u.y;lag+=hypot(u.x-c.x-u.sx,u.y-c.y-u.sy)}
 c.alive=alive;if(!alive)return
 c.hp=hp/alive;c.mx=cx/alive;c.my=cy/alive;lag/=alive
 // nearest opponent to the cohort's centre
 if((s.tick+c.id)%6===0){let d=1e9,tx=0,ty=0;near(c.mx,c.my,60,u=>{if(u.team!==c.team){const q=hypot(u.x-c.mx,u.y-c.my);if(q<d){d=q;tx=u.x;ty=u.y}}})
  const eb=s.bases[1-c.team],bd=hypot(eb.x-c.mx,eb.y-c.my)-F.BASE_R;if(bd<d&&eb.hp>0){d=bd;tx=eb.x;ty=eb.y}
  c.threat=d;c.tx=tx;c.ty=ty}
 if(!c.broken&&c.n0>1&&alive/c.n0<F.BREAK&&hypot(c.x-b.x,c.y-b.y)>F.HOME){c.broken=true;order(s,c.id,'retreat');s.events.push({type:'broken',c:c.id})}
 if(c.chase>=0&&s.tick%45===0){const e=s.cohorts[c.chase];if(e&&e.alive){c.gx=e.mx;c.gy=e.my;c.path=way(c);c.arrived=false}else c.chase=-1}
 const T=TYPES[c.kind],reach=T.range
 // close enough to fight from here, and not staring at a mesa
 const engaged=c.threat<reach*(T.siege?.96:F.HALT)&&(T.lob||T.air||clear(c.mx,c.my,c.tx,c.ty))
 let want=c.face
 if(c.path.length&&(c.order==='retreat'||!engaged)){
  const [px,py]=c.path[0],dx=px-c.x,dy=py-c.y,d=hypot(dx,dy),sp=slow*(c.order==='retreat'?1.05:.92)*(lag>12?.35:1)
  if(d<max(2,sp*dt)){c.path.shift();if(!c.path.length){c.arrived=true;if(c.order==='retreat')c.order='hold';s.events.push({type:'arrived',c:c.id})}}
  else{c.x+=dx/d*sp*dt;c.y+=dy/d*sp*dt;want=atan2(dy,dx)}
 }
 if(engaged||(c.threat<60&&!c.path.length))want=atan2(c.ty-c.my,c.tx-c.mx)
 const turn=wrap(want-c.face);c.face+=clamp(turn,-.9*dt,.9*dt)
 if((s.tick+c.id*7)%45===0||abs(turn)>.5&&s.tick%10===0)slots(s,c)
}
function acquire(s,u){
 const T=TYPES[u.type];let best=null,bs=1e9
 const eb=s.bases[1-u.team],siege=T.siege&&eb.hp>0&&hypot(eb.x-u.x,eb.y-u.y)<T.range+F.BASE_R
 if(siege){u.target=-2;return}
 const claw=T.tool==='claw',sight=claw?26:T.range
 near(u.x,u.y,sight,e=>{if(e.team===u.team)return
  const d=hypot(e.x-u.x,e.y-u.y),E=TYPES[e.type];if(d>sight||claw&&E.air)return
  // small guns look for soft targets, big guns for something worth the shell
  const sc=d/sight+.6*e.hp/e.max-(e.id===u.target?.25:0)+(T.marine||T.fine?(E.marine||E.air?-.12:.1):(E.marine&&!T.splash?.16:0))-(e.mark>s.time?.2:0)
  if(sc<bs&&sees(T,E,u.x,u.y,e.x,e.y)){bs=sc;best=e}})
 if(best)u.target=best.id
 else u.target=eb.hp>0&&hypot(eb.x-u.x,eb.y-u.y)<T.range+F.BASE_R?-2:-1
}
function move(s,u,dt){
 const T=TYPES[u.type],c=s.cohorts[u.c]
 let tx=c.x+u.sx,ty=c.y+u.sy
 const tg=u.target>=0?s.units[u.target]:null
 if(tg&&c.order!=='retreat'){
  if(T.tool==='claw'){const d=hypot(tg.x-u.x,tg.y-u.y);if(c.order!=='hold'||d<14){tx=tg.x;ty=tg.y}}
  else if(T.type==='Drones'&&c.order!=='hold'){u.wob+=dt*.9;tx+=cos(u.wob)*7;ty+=sin(u.wob*1.3)*7}
  else if(c.order==='advance'&&u.cp<0){const d=hypot(tg.x-u.x,tg.y-u.y);if(d>T.range*.9){tx+=(tg.x-u.x)/d*6;ty+=(tg.y-u.y)/d*6}}
 }
 let dx=tx-u.x,dy=ty-u.y;const d=hypot(dx,dy)||1,sp=T.speed*(c.order==='retreat'?1.12:1),v=min(sp,d*2)
 let wx=dx/d*v,wy=dy/d*v
 near(u.x,u.y,10,o=>{if(o===u||!TYPES[o.type].air!==!T.air)return;const ox=u.x-o.x,oy=u.y-o.y,q=hypot(ox,oy)||.01,lim=T.r+TYPES[o.type].r+1.3;if(q<lim){const k=(lim-q)/q*4;wx+=ox*k;wy+=oy*k}})
 if(!T.air)for(const [mx,my,r] of MESAS){const ox=u.x-mx,oy=u.y-my,q=hypot(ox,oy)||.01,lim=r+T.r+3
  if(q<lim){const k=(lim-q)/3*sp,nx=ox/q,ny=oy/q,side=(-ny*wx+nx*wy)>=0?1:-1;wx+=nx*k-ny*side*k*.9;wy+=ny*k+nx*side*k*.9}}
 {const bc=s.bases[1],ox=u.x-bc.x,oy=u.y-bc.y,q=hypot(ox,oy)||.01,lim=F.BASE_R+T.r;if(q<lim+2){const k=(lim+2-q)*sp*.5;wx+=ox/q*k;wy+=oy/q*k}}
 const wl=hypot(wx,wy);if(wl>sp){wx*=sp/wl;wy*=sp/wl}
 const a=min(1,dt*5);u.vx+=(wx-u.vx)*a;u.vy+=(wy-u.vy)*a
 u.x=clamp(u.x+u.vx*dt,-F.W/2+2,F.W/2-2);u.y=clamp(u.y+u.vy*dt,-F.H/2+2,F.H/2-2)
 if(!T.air)for(const [mx,my,r] of MESAS){const ox=u.x-mx,oy=u.y-my,q=hypot(ox,oy)||.01,lim=r+T.r+.8;if(q<lim){u.x=mx+ox/q*lim;u.y=my+oy/q*lim}}
 const spd=hypot(u.vx,u.vy)
 u.h+=clamp(wrap((spd>.7?atan2(u.vy,u.vx):c.face)-u.h),-4*dt,4*dt)
 u.walk+=(min(1,spd/T.speed)-u.walk)*min(1,dt*8);u.phase+=spd*dt/(T.stride||4.6*T.scale)
 u.cover=u.cp>=0&&d<4.5
}
function shoot(s,u,dt){
 const T=TYPES[u.type];u.cool-=dt
 let ax,ay,tg=null
 if(u.target>=0){tg=s.units[u.target];if(!tg.alive){u.target=-1;return};ax=tg.x;ay=tg.y}
 else if(u.target===-2){const b=s.bases[1-u.team];ax=b.x;ay=b.y}
 else{u.turret+=clamp(wrap(u.h-u.turret),-2*dt,2*dt);return}
 const d=hypot(ax-u.x,ay-u.y),err=wrap(atan2(ay-u.y,ax-u.x)-u.turret)
 u.turret+=clamp(err,-2.8*dt,2.8*dt)
 if(u.cool>0||abs(err)>.14||d>(T.tool==='claw'&&tg?T.range+TYPES[tg.type].r:T.range+F.BASE_R+2))return
 u.cool=T.fire*(.92+.16*rnd(s));u.kick=0
 let p=.86*(1-.42*(d/T.range)**2);if(tg){p*=1-.3*min(1,hypot(tg.vx,tg.vy)/8);if(tg.cover)p*=T.lob?.85:.68;if(!T.marine&&!T.fine)p*=TYPES[tg.type].small||1;if(TYPES[tg.type].air&&(T.siege||T.lob))p*=.5}
 if(hypot(u.vx,u.vy)>1.5&&!T.air)p*=.8
 if(u.jam>s.time)p*=.67;if(u.spot>s.time)p=min(.95,p*1.25)
 const hit=!tg||rnd(s)<p,a=rnd(s)*6.283,m=hit?0:2.5+rnd(s)*4
 s.shots.push({x0:u.x,y0:u.y,x1:ax+cos(a)*m,y1:ay+sin(a)*m,t:0,T:d/(T.lob?40:T.tool==='rail'?170:F.SHOT_V),dmg:T.dmg,splash:T.splash||0,lob:T.lob,tool:T.tool||'',mark:T.mark,to:tg?tg.id:-2,hit,team:u.team,by:u.id,k:T.scale})
 s.events.push({type:'fire',x:u.x,y:u.y,k:T.scale,team:u.team,id:u.id,tool:T.tool||''})
}
// kx, ky, kp: which way and how hard the killing blow threw him, for the view to fling the body or the wreck's parts
function hurt(s,u,dmg,kx=0,ky=0,kp=.5){
 if(!u.alive)return;if(u.shield>s.time)dmg*=.67;if(u.mark>s.time)dmg*=1.33;u.hp-=dmg;u.flash=0
 if(u.hp<=0){u.alive=false;u.hp=0;u.dead=0;const kl=hypot(kx,ky)||1;u.kx=kx/kl;u.ky=ky/kl;u.kp=kp;if(u.cp>=0){s.cover[u.cp].by=0;u.cp=-1};s.events.push({type:'death',x:u.x,y:u.y,k:TYPES[u.type].scale,team:u.team,id:u.id})}
}
function land(s,b){
 if(b.to===-2){const base=s.bases[1-b.team];if(base.hp>0){base.hp=max(0,base.hp-b.dmg);base.flash=0};s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,base:true});return}
 if(b.hit&&b.to>=0&&b.mark)s.units[b.to].mark=s.time+4
 if(b.hit&&b.to>=0)hurt(s,s.units[b.to],b.dmg,b.x1-b.x0,b.y1-b.y0,b.splash?2:b.dmg>=10?1.3:.5)
 if(b.splash)near(b.x1,b.y1,b.splash+3,e=>{if(e.team!==b.team&&e.id!==b.to&&!TYPES[e.type].air&&hypot(e.x-b.x1,e.y-b.y1)<b.splash+TYPES[e.type].r*.5)hurt(s,e,b.dmg*.3,e.x-b.x1,e.y-b.y1,2.2)})
 s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,splash:b.splash,hit:b.hit})
}
// the beacon has one light gun
function baseStep(s,b,dt){
 b.flash+=dt;if(b.hp<=0)return;b.cool-=dt;if(b.cool>0)return
 let best=null,bd=32;near(b.x,b.y,32,e=>{if(e.team!==b.team){const d=hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;best=e}}})
 if(!best){b.cool=.2;return}
 b.cool=.8;const hit=rnd(s)<.7,a=rnd(s)*6.283,m=hit?0:3+rnd(s)*3
 s.shots.push({x0:b.x,y0:b.y,x1:best.x+cos(a)*m,y1:best.y+sin(a)*m,t:0,T:bd/F.SHOT_V,dmg:10,splash:0,to:best.id,hit,team:b.team,by:-1,k:1.3,high:true})
 s.events.push({type:'fire',x:b.x,y:b.y,k:1.3,team:b.team})
}
function nearest(s,c){let best=null,bd=1e9;for(const e of s.cohorts)if(e.team!==c.team&&e.alive){const d=hypot(e.mx-c.mx,e.my-c.my);if(d<bd){bd=d;best=e}}return best}
// The defender's standing orders: Hold stays put, Counter holds until the enemy is close or the beacon is hit,
// Hunt goes for the nearest attackers from the start. With auto on, a simple computer general attacks.
function command(s){
 const bc=s.bases[1]
 for(const c of s.cohorts){if(c.team!==1||!c.alive)continue
  // a broken squad rallies once it has fallen back
  if(c.broken){if(c.order!=='retreat'){c.broken=false;c.n0=max(2,c.alive)}continue}
  if(!c.trig&&(c.stance===2||c.stance===1&&(c.threat<40||bc.hp<bc.maxHp)))c.trig=true
  // nobody sits still while the beacon is shelled from out of reach: squads with no enemy in range go and stop it, one squad at a time
  if(!c.trig&&bc.flash<1.5&&s.time>8&&c.threat>TYPES[c.kind].range*1.05&&s.time-s.sally>14){c.trig=true;s.sally=s.time}
  if(c.trig&&s.tick%30===1){const e=nearest(s,c);if(e&&c.chase!==e.id)order(s,c.id,'advance',round(e.mx),round(e.my),e.id)}
 }
 if(!s.auto)return
 for(const c of s.cohorts){if(c.team!==0||!c.alive)continue
  if(c.broken){if(c.order!=='retreat'){c.broken=false;c.n0=max(2,c.alive)}continue}
  const gx=bc.x-12,gy=round(START[c.idx][1]*.42)
  const T=TYPES[c.kind],close=c.threat<T.range*F.HALT&&T.tool!=='claw'&&(T.lob||T.air||clear(c.mx,c.my,c.tx,c.ty))
  if(close){if(c.order!=='hold')order(s,c.id,'hold')}
  else if(c.arrived&&hypot(c.x-gx,c.y-gy)>4)order(s,c.id,'advance',gx,gy)
 }
}
