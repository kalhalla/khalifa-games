// Uruk Front: large-field strategy test. The player commands cohorts; every Mek looks after itself.
// Pure data and maths, 30 steps a second. No rendering here.
export const F={W:420,H:260,HZ:30,DT:1/30,SHOT_V:80,BASE_R:14,BASE_HP:4800,REPAIR_R:36,MEK:.42,STRIDE:3.52,SPACING:6.6,HALT:.82,BREAK:.3}
export const TYPES={
 scout:{hp:44,speed:9.4,range:38,dmg:5,fire:.72,r:1.5,scale:.8,rank:2,label:'Lancer'},
 line:{hp:96,speed:5.7,range:48,dmg:13,fire:1.35,r:1.9,scale:1,rank:1,label:'Foot'},
 heavy:{hp:230,speed:3.9,range:57,dmg:30,fire:2.3,r:2.4,scale:1.28,rank:0,splash:3.2,label:'Siege'},
 hero:{hp:2600,speed:5.4,range:66,dmg:84,fire:1.25,r:3.6,scale:2.05,rank:0,splash:7,label:'Gilgamek'},
 bull:{hp:2200,speed:3.3,range:70,dmg:64,fire:2,r:4.4,scale:2.5,rank:0,splash:5,label:'Bull of Heaven'}}
export const BASES=[{x:-190,y:0,name:'Gate of Uruk'},{x:190,y:0,name:'Ember Ziggurat'}]
const HALF=[[-62,72,19],[-78,-44,15],[-24,-98,17],[-14,27,13],[-118,16,11],[-42,-28,9],[-104,102,13],[-146,-88,14]]
export const MESAS=[...HALF,...HALF.map(([x,y,r])=>[-x,-y,r])]
const ROSTER=[
 [['Gilgamek',{hero:1}],['1st Lancers',{scout:20}],['2nd Lancers',{scout:20}],['3rd Foot',{line:16,heavy:4}],['4th Foot',{line:16,heavy:4}],['5th Foot',{line:16,heavy:4}],['6th Siege',{heavy:12}]],
 [['Bull of Heaven',{bull:1}],['Red Lancers I',{scout:20}],['Red Lancers II',{scout:20}],['Red Lancers III',{scout:20}],['Ember Foot I',{line:16,heavy:4}],['Ember Foot II',{line:16,heavy:4}],['Ember Foot III',{line:16,heavy:4}],['Ember Foot IV',{line:16,heavy:4}],['Ember Siege I',{heavy:12}],['Ember Siege II',{heavy:12}]]]
// Ember's plan: [cohort index, wave, lane]. A wave stages, regroups at each leg, then goes in together.
const PLAN=[[1,0,100],[2,0,-100],[4,0,-20],[5,0,20],[6,0,56],[3,1,-100],[7,1,44],[8,1,0],[9,1,-34],[0,1,10]]
const WAVE_GO=[4,105]
const {sin,cos,atan2,hypot,min,max,abs,PI,sqrt,floor,ceil}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v))
const rnd=s=>{s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const CELL=10,GC=F.W/CELL,GR=F.H/CELL,blocked=new Uint8Array(GC*GR)
for(let j=0;j<GR;j++)for(let i=0;i<GC;i++){const x=-F.W/2+(i+.5)*CELL,y=-F.H/2+(j+.5)*CELL;blocked[j*GC+i]=MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+6)?1:0}
// rock outcrops that give cover to a holding Mek; the same on every battle so the view builds them once
export const COVER=[];{const k={seed:977};for(let i=0;i<44;i++){const x=(rnd(k)-.5)*310,y=(rnd(k)-.5)*236;if(MESAS.some(([mx,my,r])=>hypot(x-mx,y-my)<r+7)||abs(x)>150&&abs(y)<40)continue;COVER.push([x,y],[-x,-y])}}
export function clear(ax,ay,bx,by,pad=0){
 for(const [cx,cy,r0] of MESAS){const r=r0+pad,dx=bx-ax,dy=by-ay,fx=ax-cx,fy=ay-cy,a=dx*dx+dy*dy;if(a<1e-6)continue
  const t=clamp(-(fx*dx+fy*dy)/a,0,1),px=fx+dx*t,py=fy+dy*t;if(px*px+py*py<r*r)return false}
 return true
}
export function route(ax,ay,bx,by){
 if(clear(ax,ay,bx,by,5))return [[bx,by]]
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
 while(k<pts.length-1){let m=pts.length-1;while(m>k+1&&!clear(pts[k][0],pts[k][1],pts[m][0],pts[m][1],5))m--;out.push(pts[m]);k=m}
 return out
}
export function createBattle({seed=1,auto=false}={}){
 const s={seed:seed>>>0||1,tick:0,time:0,units:[],cohorts:[],shots:[],events:[],cover:[],auto,result:null,
  bases:BASES.map((b,t)=>({...b,team:t,hp:F.BASE_HP,maxHp:F.BASE_HP,cool:0,flash:9})),count:[0,0],start:[0,0]}
 s.cover=COVER.map(([x,y])=>({x,y,by:0}))
 ROSTER.forEach((list,team)=>{
  const side=team?1:-1;let row=0
  list.forEach(([name,mix],i)=>{
   const n=list.length-1,y=i?((i-1)-(n-1)/2)*(team?24:38):0,x=side*(i?(team?(i%2?150:168):150):170)
   const c={id:s.cohorts.length,team,name,idx:i,x,y,mx:x,my:y,gx:x,gy:y,path:[],order:'hold',face:team?PI:0,units:[],n0:0,alive:0,broken:false,threat:1e9,tx:0,ty:0,chase:-1,arrived:true,hp:1,
    wave:-1,lane:0,leg:0,kind:Object.keys(mix)[0]}
   for(const [type,k] of Object.entries(mix))for(let j=0;j<k;j++){
    const T=TYPES[type],u={id:s.units.length,team,type,c:c.id,x,y,px:x,py:y,vx:0,vy:0,h:c.face,turret:c.face,hp:T.hp,max:T.hp,cool:rnd(s)*T.fire,target:-1,alive:true,dead:0,
     phase:rnd(s),walk:0,kick:9,flash:9,sx:0,sy:0,cover:false,cp:-1,wob:rnd(s)*6.28}
    s.units.push(u);c.units.push(u.id)}
   c.n0=c.alive=c.units.length;s.cohorts.push(c);slots(s,c,true)
   for(const id of c.units){const u=s.units[id];u.x=u.px=c.x+u.sx;u.y=u.py=c.y+u.sy}
  })
 })
 for(const [i,w,lane] of PLAN){const c=s.cohorts.find(c=>c.team===1&&c.idx===i);c.wave=w;c.lane=lane}
 s.waves=WAVE_GO.map(go=>({go,leg:-1,wait:0}))
 s.count=[0,1].map(t=>s.units.filter(u=>u.team===t).length);s.start=[...s.count]
 return s
}
// formation: heavies in front, lancers on the rear rank, damaged Meks rotated to the back
function slots(s,c,force){
 const us=c.units.map(i=>s.units[i]).filter(u=>u.alive);if(!us.length)return
 us.sort((a,b)=>((a.hp<a.max*.35)-(b.hp<b.max*.35))||TYPES[a.type].rank-TYPES[b.type].rank||a.id-b.id)
 const cols=max(1,ceil(sqrt(us.length*1.9))),rows=ceil(us.length/cols),ca=cos(c.face),sa=sin(c.face)
 const hold=c.order==='hold'&&c.arrived
 us.forEach((u,k)=>{
  const r=floor(k/cols),inRow=min(cols,us.length-r*cols),q=k%cols
  const f=((rows-1)/2-r)*F.SPACING,l=(q-(inRow-1)/2)*F.SPACING*(TYPES[u.type].rank?1:1.15)
  u.sx=f*ca-l*sa;u.sy=f*sa+l*ca
  if(u.cp>=0){s.cover[u.cp].by=0;u.cp=-1}
 })
 if(hold&&us.length>1)for(const u of us){
  let best=-1,bd=15;const x=c.x+u.sx,y=c.y+u.sy
  for(let i=0;i<s.cover.length;i++){const p=s.cover[i];if(p.by)continue;const d=hypot(p.x-x,p.y-y);if(d<bd){bd=d;best=i}}
  if(best>=0){u.cp=best;s.cover[best].by=1;const p=s.cover[best];u.sx=p.x-ca*3.4-c.x;u.sy=p.y-sa*3.4-c.y}
 }
}
export function order(s,cid,kind,x,y,chase=-1){
 const c=s.cohorts[cid];if(!c||!c.alive||(x!=null&&!(isFinite(x)&&isFinite(y))))return
 c.order=kind;c.chase=chase;c.arrived=false
 if(kind==='retreat'){const b=s.bases[c.team];x=b.x+(c.team?-1:1)*12;y=clamp(c.y*.3,-22,22)}
 if(kind==='hold'&&x==null){x=c.x;y=c.y}
 c.gx=clamp(x,-F.W/2+6,F.W/2-6);c.gy=clamp(y,-F.H/2+6,F.H/2-6);c.path=route(c.x,c.y,c.gx,c.gy)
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
 for(const c of s.cohorts)if(c.alive)cohortStep(s,c,dt)
 for(const u of s.units){
  if(!u.alive){u.dead+=dt;continue}
  u.kick+=dt;u.flash+=dt;u.px=u.x;u.py=u.y
  if((s.tick+u.id)%8===0)acquire(s,u)
  move(s,u,dt);shoot(s,u,dt)
 }
 for(let i=s.shots.length-1;i>=0;i--){const b=s.shots[i];b.t+=dt;if(b.t>=b.T){land(s,b);s.shots.splice(i,1)}}
 for(const b of s.bases)baseStep(s,b,dt)
 if(s.tick%15===0){
  s.count=[0,0];for(const u of s.units)if(u.alive)s.count[u.team]++
  for(const t of [0,1]){const lost=s.bases[t].hp<=0||!s.count[t];if(lost&&!s.result){s.result={win:1-t,why:s.bases[t].hp<=0?s.bases[t].name+' has fallen':(t?'Ember':'Dawn')+' army destroyed',title:t?'Uruk stands':'Uruk has fallen'};s.events.push({type:'result',result:s.result})}}
 }
 return s
}
function cohortStep(s,c,dt){
 const us=c.units,b=s.bases[c.team];let alive=0,hp=0,slow=99,cx=0,cy=0,lag=0
 for(const id of us){const u=s.units[id];if(!u.alive)continue;alive++;hp+=u.hp/u.max;slow=min(slow,TYPES[u.type].speed);cx+=u.x;cy+=u.y;lag+=hypot(u.x-c.x-u.sx,u.y-c.y-u.sy)}
 c.alive=alive;if(!alive)return
 c.hp=hp/alive;c.mx=cx/alive;c.my=cy/alive;lag/=alive
 // nearest opponent to the cohort's centre
 if((s.tick+c.id)%6===0){let d=1e9,tx=0,ty=0;near(c.mx,c.my,95,u=>{if(u.team!==c.team){const q=hypot(u.x-c.mx,u.y-c.my);if(q<d){d=q;tx=u.x;ty=u.y}}})
  const eb=s.bases[1-c.team],bd=hypot(eb.x-c.mx,eb.y-c.my)-F.BASE_R;if(bd<d&&eb.hp>0){d=bd;tx=eb.x;ty=eb.y}
  c.threat=d;c.tx=tx;c.ty=ty}
 if(!c.broken&&c.n0>1&&alive/c.n0<F.BREAK&&hypot(c.x-b.x,c.y-b.y)>F.REPAIR_R){c.broken=true;order(s,c.id,'retreat');s.events.push({type:'broken',c:c.id})}
 if(c.chase>=0&&s.tick%45===0){const e=s.cohorts[c.chase];if(e&&e.alive){c.gx=e.mx;c.gy=e.my;c.path=route(c.x,c.y,c.gx,c.gy);c.arrived=false}else c.chase=-1}
 const reach=c.kind==='scout'?TYPES.scout.range:c.kind==='heavy'?TYPES.heavy.range:c.kind==='line'?TYPES.line.range:TYPES[c.kind].range
 const engaged=c.threat<reach*(c.kind==='heavy'||c.kind==='bull'?.96:F.HALT)
 let want=c.face
 if(c.path.length&&(c.order==='retreat'||!engaged)){
  const [px,py]=c.path[0],dx=px-c.x,dy=py-c.y,d=hypot(dx,dy),sp=slow*(c.order==='retreat'?1.05:.92)*(lag>9?.35:1)
  if(d<max(2,sp*dt)){c.path.shift();if(!c.path.length){c.arrived=true;if(c.order==='retreat')c.order='hold';s.events.push({type:'arrived',c:c.id})}}
  else{c.x+=dx/d*sp*dt;c.y+=dy/d*sp*dt;want=atan2(dy,dx)}
 }
 if(engaged||(c.threat<95&&!c.path.length))want=atan2(c.ty-c.my,c.tx-c.mx)
 const turn=wrap(want-c.face);c.face+=clamp(turn,-.9*dt,.9*dt)
 if((s.tick+c.id*7)%45===0||abs(turn)>.5&&s.tick%10===0)slots(s,c)
}
function acquire(s,u){
 const T=TYPES[u.type];let best=null,bs=1e9
 const eb=s.bases[1-u.team],siege=T.rank===0&&eb.hp>0&&hypot(eb.x-u.x,eb.y-u.y)<T.range+F.BASE_R
 if(siege&&u.type!=='hero'){u.target=-2;return}
 near(u.x,u.y,T.range,e=>{if(e.team===u.team)return
  const d=hypot(e.x-u.x,e.y-u.y);if(d>T.range)return
  const sc=d/T.range+.6*e.hp/e.max-(e.id===u.target?.25:0)+(TYPES[e.type].rank===2?.15:0)
  if(sc<bs&&clear(u.x,u.y,e.x,e.y)){bs=sc;best=e}})
 if(best)u.target=best.id
 else{const b=s.bases[1-u.team];u.target=b.hp>0&&hypot(b.x-u.x,b.y-u.y)<T.range+F.BASE_R?-2:-1}
}
function move(s,u,dt){
 const T=TYPES[u.type],c=s.cohorts[u.c]
 let tx=c.x+u.sx,ty=c.y+u.sy
 const tg=u.target>=0?s.units[u.target]:null
 if(tg&&c.order!=='retreat'){
  if(u.type==='scout'&&c.order!=='hold'){u.wob+=dt*.9;tx+=cos(u.wob)*9;ty+=sin(u.wob*1.3)*9}
  else if(c.order==='advance'&&u.cp<0){const d=hypot(tg.x-u.x,tg.y-u.y);if(d>T.range*.9){tx+=(tg.x-u.x)/d*7;ty+=(tg.y-u.y)/d*7}}
 }
 let dx=tx-u.x,dy=ty-u.y;const d=hypot(dx,dy)||1,sp=T.speed*(c.order==='retreat'?1.12:1),v=min(sp,d*2)
 let wx=dx/d*v,wy=dy/d*v
 near(u.x,u.y,7,o=>{if(o===u)return;const ox=u.x-o.x,oy=u.y-o.y,q=hypot(ox,oy)||.01,lim=T.r+TYPES[o.type].r+1.3;if(q<lim){const k=(lim-q)/q*4;wx+=ox*k;wy+=oy*k}})
 for(const [mx,my,r] of MESAS){const ox=u.x-mx,oy=u.y-my,q=hypot(ox,oy)||.01,lim=r+T.r+4
  if(q<lim){const k=(lim-q)/4*sp,nx=ox/q,ny=oy/q,side=(-ny*wx+nx*wy)>=0?1:-1;wx+=nx*k-ny*side*k*.9;wy+=ny*k+nx*side*k*.9}}
 const wl=hypot(wx,wy);if(wl>sp){wx*=sp/wl;wy*=sp/wl}
 const a=min(1,dt*5);u.vx+=(wx-u.vx)*a;u.vy+=(wy-u.vy)*a
 u.x=clamp(u.x+u.vx*dt,-F.W/2+2,F.W/2-2);u.y=clamp(u.y+u.vy*dt,-F.H/2+2,F.H/2-2)
 for(const [mx,my,r] of MESAS){const ox=u.x-mx,oy=u.y-my,q=hypot(ox,oy)||.01,lim=r+T.r;if(q<lim){u.x=mx+ox/q*lim;u.y=my+oy/q*lim}}
 const spd=hypot(u.vx,u.vy)
 u.h+=clamp(wrap((spd>.7?atan2(u.vy,u.vx):c.face)-u.h),-4*dt,4*dt)
 u.walk+=(min(1,spd/T.speed)-u.walk)*min(1,dt*8);u.phase+=spd*dt/(F.STRIDE*F.MEK*T.scale)
 u.cover=u.cp>=0&&d<3.5
 const b=s.bases[u.team];if(u.hp<u.max&&u.flash>4&&b.hp>0&&hypot(u.x-b.x,u.y-b.y)<F.REPAIR_R)u.hp=min(u.max,u.hp+u.max*.06*dt)
}
function shoot(s,u,dt){
 const T=TYPES[u.type];u.cool-=dt
 let ax,ay,tg=null
 if(u.target>=0){tg=s.units[u.target];if(!tg.alive){u.target=-1;return};ax=tg.x;ay=tg.y}
 else if(u.target===-2){const b=s.bases[1-u.team];ax=b.x;ay=b.y}
 else{u.turret+=clamp(wrap(u.h-u.turret),-2*dt,2*dt);return}
 const d=hypot(ax-u.x,ay-u.y),err=wrap(atan2(ay-u.y,ax-u.x)-u.turret)
 u.turret+=clamp(err,-2.8*dt,2.8*dt)
 if(u.cool>0||abs(err)>.14||d>T.range+F.BASE_R+2)return
 u.cool=T.fire*(.92+.16*rnd(s));u.kick=0
 let p=.86*(1-.42*(d/T.range)**2);if(tg){p*=1-.3*min(1,hypot(tg.vx,tg.vy)/8);if(tg.cover)p*=.55}
 if(hypot(u.vx,u.vy)>1.5)p*=.8
 const hit=!tg||rnd(s)<p,a=rnd(s)*6.283,m=hit?0:2.5+rnd(s)*4
 s.shots.push({x0:u.x,y0:u.y,x1:ax+cos(a)*m,y1:ay+sin(a)*m,t:0,T:d/F.SHOT_V,dmg:T.dmg,splash:T.splash||0,to:tg?tg.id:-2,hit,team:u.team,by:u.id,k:T.scale})
 s.events.push({type:'fire',x:u.x,y:u.y,k:T.scale,team:u.team})
}
function hurt(s,u,dmg){
 if(!u.alive)return;u.hp-=dmg;u.flash=0
 if(u.hp<=0){u.alive=false;u.hp=0;u.dead=0;if(u.cp>=0){s.cover[u.cp].by=0;u.cp=-1};s.events.push({type:'death',x:u.x,y:u.y,k:TYPES[u.type].scale,team:u.team,id:u.id})}
}
function land(s,b){
 if(b.to===-2){const base=s.bases[1-b.team];if(base.hp>0){base.hp=max(0,base.hp-b.dmg);base.flash=0};s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,base:true});return}
 if(b.hit&&b.to>=0)hurt(s,s.units[b.to],b.dmg)
 if(b.splash)near(b.x1,b.y1,b.splash+3,e=>{if(e.team!==b.team&&e.id!==b.to&&hypot(e.x-b.x1,e.y-b.y1)<b.splash+TYPES[e.type].r*.5)hurt(s,e,b.dmg*.3)})
 s.events.push({type:'impact',x:b.x1,y:b.y1,k:b.k,splash:b.splash,hit:b.hit})
}
function baseStep(s,b,dt){
 b.flash+=dt;if(b.hp<=0)return;b.cool-=dt;if(b.cool>0)return
 let best=null,bd=82;near(b.x,b.y,82,e=>{if(e.team!==b.team){const d=hypot(e.x-b.x,e.y-b.y);if(d<bd){bd=d;best=e}}})
 if(!best){b.cool=.2;return}
 b.cool=.6;const hit=rnd(s)<.75,a=rnd(s)*6.283,m=hit?0:3+rnd(s)*3
 s.shots.push({x0:b.x,y0:b.y,x1:best.x+cos(a)*m,y1:best.y+sin(a)*m,t:0,T:bd/F.SHOT_V,dmg:18,splash:0,to:best.id,hit,team:b.team,by:-1,k:1.6,high:true})
 s.events.push({type:'fire',x:b.x,y:b.y,k:1.6,team:b.team})
}
// --- generals. Ember always runs on its plan; Dawn only when auto-command is on
function command(s){
 const gate=s.bases[0]
 let alarm=false;near(s.bases[1].x,s.bases[1].y,110,u=>{if(u.team===0)alarm=true})
 const legs=c=>[[64,c.lane],[-54,c.lane*.75],[gate.x+36,c.lane*.22]]
 s.waves.forEach((w,wi)=>{
  if(alarm)w.go=min(w.go,s.time)
  if(s.time<w.go||w.leg>=2)return
  const m=s.cohorts.filter(c=>c.team===1&&c.alive&&!c.broken&&c.wave===wi);if(!m.length)return
  w.wait+=.5
  if(w.leg<0||m.every(c=>c.arrived)||w.wait>(w.leg?34:44)){w.leg++;w.wait=0;for(const c of m){const [x,y]=legs(c)[w.leg];order(s,c.id,'advance',x,y)}}
 })
 for(const c of s.cohorts){if(c.team!==1||!c.alive)continue
  if(c.broken){if(c.order!=='retreat'&&c.hp>.85){c.broken=false;c.n0=max(2,c.alive);c.wave=-1;c.leg=0;c.arrived=true}continue}
  // rallied cohorts, and anyone whose wave has finished its plan, press on alone
  if((c.wave<0||s.waves[c.wave].leg>=2)&&c.arrived&&c.threat>TYPES[c.kind].range*F.HALT){
   const l=legs(c);if(c.wave>=0)c.leg=3
   if(c.leg<3){const [x,y]=l[c.leg++];order(s,c.id,'advance',x,y)}
   else if(hypot(c.x-l[2][0],c.y-l[2][1])>12||c.threat>60)order(s,c.id,'advance',gate.x+20,clamp(c.y,-20,20))
  }
 }
 if(!s.auto)return
 // auto-command: a compact arc in front of the gate, rotate hurt cohorts back to repair,
 // send the lancers and Gilgamek at siege units, and counter-attack once Ember is spent
 const push=s.count[1]<s.count[0]*.7
 let lull=true;for(const e of s.cohorts)if(e.team===1&&e.alive&&hypot(e.mx-gate.x,e.my-gate.y)<175)lull=false
 let prey=null,pd=150;for(const e of s.cohorts)if(e.team===1&&e.alive&&(e.kind==='heavy'||e.kind==='bull')){const d=hypot(e.mx-gate.x,e.my-gate.y);if(d<pd){pd=d;prey=e}}
 for(const c of s.cohorts){if(c.team!==0||!c.alive)continue
  if(c.broken){if(c.order!=='retreat'&&c.hp>.9){c.broken=false;c.n0=max(2,c.alive)}continue}
  if((c.hp<.45||(lull&&c.hp<.85))&&c.n0>1&&!c.rest){order(s,c.id,'retreat');c.rest=true;continue}
  if(c.rest){if(c.order!=='retreat'&&c.hp>.92)c.rest=false;else continue}
  if(prey&&!push&&(c.kind==='scout'||c.kind==='hero')){if(c.chase!==prey.id)order(s,c.id,'advance',prey.mx,prey.my,prey.id);continue}
  const lane=c.idx?((c.idx-1)-2.5)*21:0
  const gx=push?s.bases[1].x-44:(c.kind==='scout'?-128:c.kind==='hero'?-136:-134+abs(lane)*.2),gy=push?lane*.5:lane
  if(hypot(c.gx-gx,c.gy-gy)>8||c.chase>=0)order(s,c.id,push?'advance':'hold',gx,gy)
 }
}
