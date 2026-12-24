// Mars Wars: who thinks what. sim.mjs is the field and the shooting; this file decides where everyone goes.
// A player's order goes to a whole squad. Rifle squads split into fire teams of five or six, each with a lane of its own; in contact
// some teams shoot from cover while others run to the next. Each vehicle is a team of one and behaves by its role.
// Reactions (diving clear, dragging a mate, a flank) are short and end by going back to the order.
// Same seed and orders, same battle: chance only through rnd(s), and nothing is kept outside s from one step to the next.
import {F,TYPES,BASES,SPOT,PRICE,FUEL,rnd,sight,wall,openSpot,eachSpot,route,price,near,lob,order,freeSpot,covered,smoky,walkable} from './sim.mjs'
import {KIND} from './places.mjs'
const {sin,cos,atan2,hypot,min,max,abs,PI,sqrt,floor,ceil,round}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v))
const hash=v=>{const q=sin(v*127.1+311.7)*43758.5453;return q-floor(q)}
const THINK=6
export function setAct(u,a){if(u.act!==a){u.act=a;u.actT=0}}
// a word shouted now and then: never more than one every two seconds for the whole field
export function bark(s,u,word){if(!u||s.time-s.barkT<(word==='Flank'||word==='Medic'||word==='Smoke'?2.2:4))return;s.barkT=s.time;s.tally.bark++;s.events.push({type:'bark',id:u.id,word})}
export function dive(s,u,dx,dy){
 const d=hypot(dx,dy);if(d<.3){const a=rnd(s)*6.283;dx=cos(a);dy=sin(a)}else{dx/=d;dy/=d}
 u.dodge=.42;u.dx=dx;u.dy=dy;u.low=s.time+1.35+rnd(s)*.5;u.busy=0;freeSpot(s,u);u.sup=max(u.sup,.35);setAct(u,'prone');s.tally.dive++;bark(s,u,'Incoming')
}
// --- forming up
const SHAPE=[[2,.2],[-1.6,3.9],[-1,-4.1],[-5.2,1],[1.1,7.4],[-4.6,-6.8],[-7.6,4.6],[-7.8,-2.2]]
export function teamsFor(s,c){
 const men=c.units,T=TYPES[c.kind],size=T.marine?(men.length%6===0&&men.length<30?6:5):1,n=ceil(men.length/size)
 for(let k=0;k<n;k++){
  const tm={id:s.teams.length,c:c.id,k,units:men.slice(k*size,k*size+size),n:0,x:0,y:0,gx:0,gy:0,mx:0,my:0,face:c.face,path:[],left:0,lag:0,mode:'hold',t:hash(c.id*9+k)*2,arr:true,need:false,wait:0,
   thr:99,ex:0,ey:0,see:false,seen:-9,sup:0,shy:0,quiet:0,flank:0,gren:3+hash(c.id*5+k)*5,off:-9,rest:0,pat:0,jx:0,jy:0,px:0,py:0,sx:999,sy:0,still:0,shots:0,side:hash(c.id*3.7+k)>.5?1:-1}
  // a loose clump, three teams across: never a grid
  const wide=T.marine?3:min(3,n),r=floor(k/wide),q=k%wide,inRow=min(wide,n-r*wide),g=T.marine?9:T.gap*1.15,h=v=>hash(c.id*31+k*7+v)-.5
  const f=-r*g+(q%2?-3:1)+h(1)*4,l=(q-(inRow-1)/2)*g+h(2)*4
  const p=openSpot(c.x+f*cos(c.face)-l*sin(c.face),c.y+f*sin(c.face)+l*cos(c.face),T.marine?2.2:T.r+1.2);tm.x=tm.mx=tm.gx=p[0];tm.y=tm.my=tm.gy=p[1]
  s.teams.push(tm);c.teams.push(tm.id);shape(s,tm);tm.n=tm.units.length
  for(const id of tm.units){const u=s.units[id];u.tm=tm.id;const [x,y]=openSpot(tm.x+u.ox,tm.y+u.oy,T.r+1,false);u.x=u.px=u.tx=x;u.y=u.py=u.ty=y}
 }
}
// each man's place in the team's loose wedge, turned to the way it is going
function shape(s,tm){const ca=cos(tm.face),sa=sin(tm.face),one=tm.units.length===1;tm.units.forEach((id,i)=>{const u=s.units[id],[a,b]=SHAPE[i%8],f=one?0:a+(hash(id*3.1)-.5)*1.7,l=one?0:b+(hash(id*5.3)-.5)*1.7;u.ox=f*ca-l*sa;u.oy=f*sa+l*ca})}
// an order arrives: every team gets a place in the squad's new line, and keeps its own side so lanes don't cross
export function sendTeams(s,c,stay){
 const T=TYPES[c.kind],live=c.teams.map(i=>s.teams[i]).filter(t=>t.n>0),n=live.length;if(!n)return
 const back=c.order==='retreat'
 if(stay){for(const t of live){const [x,y]=openSpot(t.mx,t.my,T.marine?2.2:T.r+1.2);t.gx=t.x=x;t.gy=t.y=y;t.path=[];t.need=false;t.arr=true;t.left=0;mode(t,'hold');t.t=9;t.flank=0}return}
 const p=c.path,m=p.length,[ax,ay]=m>1?p[m-2]:[c.mx,c.my];let a=atan2(c.gy-ay,c.gx-ax);if(hypot(c.gx-ax,c.gy-ay)<3)a=c.face
 const ca=cos(a),sa=sin(a),gap=T.marine?8.2:T.air?9:T.gap*1.1,eb=s.bases[1],ring=!c.team&&!back&&c.chase<0&&hypot(c.gx-eb.x,c.gy-eb.y)<22
 live.sort((p,q)=>(-(p.mx-c.mx)*sa+(p.my-c.my)*ca)-(-(q.mx-c.mx)*sa+(q.my-c.my)*ca)||p.id-q.id)
 live.forEach((t,i)=>{
  const h=v=>hash(t.id*7+v+c.gx)-.5,deep=T.marine?(i%2?-7:1):(i%2?-gap*.8:0),f=deep+h(1)*5+(c.chase>=0?-10:0)
  const l=(i-(n-1)/2)*gap*(T.marine?1:.8)+h(2)*3.4
  ;[t.gx,t.gy]=openSpot(c.gx+(back?.6:1)*(f*ca-l*sa),c.gy+(back?.6:1)*(f*sa+l*ca),T.marine?2.4:min(4.5,T.r+1.4))
  // sent at an enemy: close in on a wide arc, each squad from its own side
  if(c.chase>=0&&T.marine){const w=a+PI-(i-(n-1)/2)*.36-(c.idx%3-1)*.75+h(3)*.2,q=15+h(4)*5+(i%2?4:0);[t.gx,t.gy]=openSpot(c.gx+cos(w)*q,c.gy+sin(w)*q,2.4)}
  // sent at the beacon: spread round it, everyone within reach
  if(ring){const w=atan2(ay-eb.y,ax-eb.x)-(c.idx%3-1)*.55-(i-(n-1)/2)*(T.marine?.4:.5)+h(3)*.2,q=(T.marine?15:min(24,T.range*.7))+h(4)*4+(i%2?3:0);[t.gx,t.gy]=openSpot(eb.x+cos(w)*q,eb.y+sin(w)*q,T.marine?2.4:min(4.5,T.r+1.4))}
  t.arr=false;t.flank=0;t.pat=0;t.need=true;t.jx=t.jy=0
  // falling back by turns: half the teams cover the other half
  t.wait=back&&!c.broken&&T.marine&&t.thr<32&&i%2?s.time+2:0
  if(t.mode==='hold'||back)mode(t,back&&t.wait?'fire':'go')
 })
 if(back&&T.marine&&!c.broken){const t=live.reduce((p,q)=>q.thr<p.thr?q:p);if(t.thr<34)smoke(s,c,t)}
}
const mode=(t,m)=>{if(t.mode!==m){t.mode=m;t.t=0}}
// --- cover: the best free place near a point with something solid between it and the enemy
let _s0,_x,_y,_ex,_ey,_bi,_bv,_rr
function rate(i){
 if(_s0.taken[i])return;const P=SPOT,x=P.x[i],y=P.y[i],dx=x-_x,dy=y-_y,d=sqrt(dx*dx+dy*dy);if(d>_rr)return
 const ex=_ex-x,ey=_ey-y,D=sqrt(ex*ex+ey*ey)||1,f=(ex*P.nx[i]+ey*P.ny[i])/D
 // behind low things look straight over the top; at a building, use the corner so that you can still see past it
 let v=d
 if(P.low[i]){if(f<.35)return;v-=5*f}else{if(f<.2||f>.86)return;v-=4.5}
 if(v>=_bv)return
 for(const w of _fuel)if((w[0]-x)**2+(w[1]-y)**2<w[2]*w[2]){v+=14;break}
 if(v<_bv&&(P.low[i]||D>45||sight(x+P.nx[i]*-.4,y+P.ny[i]*-.4,_ex,_ey))){_bv=v;_bi=i}
}
let _fuel=[]
function findCover(s,x,y,ex,ey,r=9){_s0=s;_x=x;_y=y;_ex=ex;_ey=ey;_rr=r;_bi=-1;_bv=r-1;_fuel=FUEL;eachSpot(x,y,r,rate);return _bi}
function take(s,u,i){freeSpot(s,u);u.cp=i;s.taken[i]=1;u.tx=SPOT.x[i];u.ty=SPOT.y[i]}
// everyone in the team finds something to get behind near its anchor. Returns how many did
function dig(s,tm,ex,ey){
 let n=0;for(const id of tm.units){const u=s.units[id];if(!u.alive||u.act==='down'||u.aid>=0)continue
  const x=tm.x+u.ox,y=tm.y+u.oy;freeSpot(s,u);const i=findCover(s,x,y,ex,ey);if(i>=0){take(s,u,i);n++}else [u.tx,u.ty]=openSpot(x,y,1.6,true);u.rp=null}
 return n}
// teams keep off each other's ground
function apart(s,t,k=.7){const team=s.cohorts[t.c].team;let x=t.x,y=t.y;for(const o of s.teams){if(o===t||!o.n||s.cohorts[o.c].team!==team)continue;const one=o.units.length===1&&!TYPES[s.cohorts[o.c].kind].marine;if(one&&TYPES[s.cohorts[o.c].kind].air)continue;const dx=x-(one?o.mx:o.x),dy=y-(one?o.my:o.y),d=hypot(dx,dy)||.1,l=one?6:10;if(d<l){x+=dx/d*(l-d)*k;y+=dy/d*(l-d)*k}}
 if(k<.5){const ca=cos(t.face),sa=sin(t.face),side=-(x-t.x)*sa+(y-t.y)*ca;x=t.x-side*sa;y=t.y+side*ca} // on the march, only sideways
 const p=openSpot(x,y,1.8);if(walkable(p[0],p[1]))[t.x,t.y]=p}
// another team just ahead on the same ground: hang back and let it get clear
function crowded(s,t){const team=s.cohorts[t.c].team;for(const o of s.teams){if(o===t||!o.n||o.mode==='hold'||s.cohorts[o.c].team!==team||!TYPES[s.cohorts[o.c].kind].marine)continue;const dx=o.x-t.x,dy=o.y-t.y;if(dx*dx+dy*dy<100&&(dx*cos(t.face)+dy*sin(t.face)>1||o.id<t.id&&dx*dx+dy*dy<9))return true}return false}
function smoke(s,c,t){
 if(s.time-c.smokeT<24||s.smokes.length>5)return false;const d=hypot(t.ex-t.mx,t.ey-t.my)||1,u=t.units.map(i=>s.units[i]).find(u=>u.alive&&!u.act&&u.aid<0);if(!u)return false
 c.smokeT=s.time;const r=min(17,max(8,d*.55));throwAt(s,u,t.mx+(t.ex-t.mx)/d*r,t.my+(t.ey-t.my)/d*r,true);bark(s,u,'Smoke');return true}
function throwAt(s,u,x,y,sm){u.fx=x;u.fy=y;u.busy=sm?2:1;setAct(u,'throw');u.look=atan2(y-u.y,x-u.x);u.h=u.look}
// walk a team's anchor along its path
function advance(t,d){while(d>0&&t.path.length){const [px,py]=t.path[0],dx=px-t.x,dy=py-t.y,q=hypot(dx,dy);if(q>.01)t.face+=clamp(wrap(atan2(dy,dx)-t.face),-.5,.5);if(q<=d){t.x=px;t.y=py;d-=q;t.path.shift()}else{t.x+=dx/q*d;t.y+=dy/q*d;d=0}}}
const lengthOf=t=>{let x=t.x,y=t.y,d=0;for(const [a,b] of t.path){d+=hypot(a-x,b-y);x=a;y=b}return d}
// --- routes, at most two a step. Teams of a squad pay to use each other's streets
function routes(s){
 let n=0;const N=s.teams.length;for(let k=0;k<N&&n<2;k++){const t=s.teams[s.rq=(s.rq+1)%N];if(!t.need||!t.n)continue
  t.need=false;const c=s.cohorts[t.c],T=TYPES[c.kind];let gx=t.gx,gy=t.gy
  if(t.flank){gx=t.fx;gy=t.fy}
  if(T.air){t.path=[[gx,gy]];t.left=lengthOf(t);continue}
  n++;PRICE.fill(0);for(let x=-F.W/2+2;x<F.W/2;x+=5)for(const y of [1-F.H/2,6-F.H/2,F.H/2-1,F.H/2-6])price(x,y,1.2)
  if(T.marine)for(const i of c.teams){const o=s.teams[i];if(o===t||!o.n)continue;let x=o.x,y=o.y;for(const [a,b] of o.path){const d=hypot(a-x,b-y),m=ceil(d/5);for(let q=1;q<=m;q++)price(x+(a-x)*q/m,y+(b-y)*q/m,F.LANE,1);x=a;y=b}}
  if(t.flank)price(t.ex,t.ey,5,2)
  t.path=route(t.x,t.y,gx,gy,PRICE);t.left=lengthOf(t)}
}
export function think(s,dt){
 if(s.tick%15===1)generals(s)
 if(s.tick%15===8)fuelWatch(s)
 // a fallen building opens ways through: teams still on the road look again
 if(s.torn){s.torn=0;for(const t of s.teams)if(t.n&&t.path.length>1)t.need=true}
 routes(s)
 for(const c of s.cohorts)if(c.alive||s.tick%30===0)squad(s,c)
 for(const t of s.teams)if(t.n){
  t.t+=dt;const c=s.cohorts[t.c],T=TYPES[c.kind]
  if((s.tick+t.id)%THINK===0){look(s,t,T);if(!t.n)continue;if(T.marine)fireTeam(s,c,t,T);else vehicle(s,c,t,T,s.units[t.units[0]])}
  roll(s,c,t,T,dt)}
 for(const u of s.units)if(u.alive&&TYPES[u.type].marine)man(s,u)
}
// which fuel stores have the enemy standing round them and none of ours
function fuelWatch(s){
 s.hot[0]=s.hot[1]=-1;const best=[1,1];for(const w of s.works){if(!w.alive)continue;const R=KIND[w.k].fuel;if(R<5)continue
  let a=0,b=0;near(s,w.x,w.y,R,u=>{if(!TYPES[u.type].air&&u.act!=='down'&&hypot(u.x-w.x,u.y-w.y)<R*.85){const v=TYPES[u.type].marine?1:3;if(u.team)b+=v;else a+=v}})
  if(!a&&b>best[0]){best[0]=b;s.hot[0]=w.id}if(!b&&a>best[1]){best[1]=a;s.hot[1]=w.id}}
}
// --- the squad: head count, nearest enemy, whether it has arrived or broken, and whose turn it is to run
function squad(s,c){
 if((s.tick+c.id)%6)return
 let n=0,hp=0,x=0,y=0,arr=0,live=0,left=0,going=0,thr=99,ex=0,ey=0
 for(const id of c.units){const u=s.units[id];if(!u.alive)continue;if(u.act==='down')continue;n++;hp+=u.hp/u.max;x+=u.x;y+=u.y}
 c.alive=n
 if(!n){for(const id of c.units){const u=s.units[id];if(u.alive&&u.act==='down'&&u.actT>6)perish(s,u)}for(const i of c.teams)s.teams[i].n=0;return}
 c.hp=hp/n;c.x=c.mx=x/n;c.y=c.my=y/n;c.value=n*(TYPES[c.kind].marine?1:30/c.units.length)*(.4+.6*c.hp)
 for(const i of c.teams){const t=s.teams[i];if(!t.n)continue;live++;left+=t.left;if(t.arr)arr++;if(t.mode==='bound'||t.mode==='flank')going++;if(t.thr<thr){thr=t.thr;ex=t.ex;ey=t.ey}}
 c.left=left/max(1,live);c.live=live;c.going=going;c.threat=thr;c.tx=ex;c.ty=ey
 const eb=s.bases[1-c.team];if(eb.hp>0){const d=hypot(eb.x-c.mx,eb.y-c.my)-F.BASE_R;if(d<c.threat){c.threat=d;c.tx=eb.x;c.ty=eb.y}}
 c.face+=clamp(wrap((thr<60?atan2(c.ty-c.my,c.tx-c.mx):c.path.length?atan2(c.path[0][1]-c.my,c.path[0][0]-c.mx):c.face)-c.face),-.3,.3)
 while(c.path.length>1&&hypot(c.path[0][0]-c.mx,c.path[0][1]-c.my)<12)c.path.shift()
 if(!c.arrived&&arr>=live*.7){c.arrived=true;c.path=[];if(c.order==='retreat')c.order='hold';s.events.push({type:'arrived',c:c.id})}
 const b=s.bases[c.team];if(!c.broken&&c.n0>1&&n/c.n0<F.BREAK&&hypot(c.mx-b.x,c.my-b.y)>F.HOME){c.broken=true;const D=hypot(b.x-c.mx,b.y-c.my),k=min(1,58/D);order(s,c.id,'retreat',c.mx+(b.x-c.mx)*k,c.my+(b.y*.5-c.my)*k*.6);s.events.push({type:'broken',c:c.id})}
 if(c.chase>=0&&s.time-c.since>1.5){const e=s.cohorts[c.chase];if(e&&e.alive){if(hypot(e.mx-c.gx,e.my-c.gy)>9){c.since=s.time;c.gx=e.mx;c.gy=e.my;c.arrived=false;c.path=TYPES[c.kind].air?[[c.gx,c.gy]]:route(c.mx,c.my,c.gx,c.gy);const quiet=c.teams.map(i=>[s.teams[i],s.teams[i].mode,s.teams[i].t]);sendTeams(s,c,false);for(const [t,m,q] of quiet)if(m!=='hold'){t.mode=m;t.t=q}}}else{c.chase=-1;order(s,c.id,'hold')}}
 if(!TYPES[c.kind].marine)return
 // two men left on their own join another team
 for(const i of c.teams){const t=s.teams[i];if(!t.n||t.n>2||live<2)continue;let best=null,bd=40;for(const j of c.teams){const o=s.teams[j];if(o===t||!o.n||o.n>4)continue;const d=hypot(o.mx-t.mx,o.my-t.my);if(d<bd){bd=d;best=o}}
  if(best){best.units=best.units.filter(id=>s.units[id].alive);for(const id of t.units)if(s.units[id].alive){s.units[id].tm=best.id;best.units.push(id)}t.units=[];t.n=0;shape(s,best);break}}
 // one team is stuck under fire: send another round the side
 if(c.order!=='retreat'&&live>2&&s.time-c.flankT>9){
  let pin=null;for(const i of c.teams){const t=s.teams[i];if(t.n&&t.mode==='fire'&&t.thr<34&&t.see&&(t.shy>1||t.t>4)&&(!pin||t.shy>pin.shy))pin=t}
  if(pin&&(c.order==='advance'||pin.thr<24)){let go=null,bv=1e9;for(const i of c.teams){const t=s.teams[i];if(!t.n||t===pin||t.n<3||t.mode==='flank'||t.sup>.75)continue;const d=hypot(t.mx-pin.mx,t.my-pin.my);const v=abs(d-14)+t.sup*20;if(d<56&&v<bv){bv=v;go=t}}
   if(go){const dx=pin.ex-pin.mx,dy=pin.ey-pin.my,d=hypot(dx,dy)||1,side=((go.mx-pin.mx)*-dy+(go.my-pin.my)*dx)>=0?1:-1
    let spot=null;for(const q of [side,-side]){const p=openSpot(pin.ex-dy/d*17*q-dx/d*3,pin.ey+dx/d*17*q-dy/d*3,2.4);if(sight(p[0],p[1],pin.ex,pin.ey)&&abs(p[1])<F.H/2-6){spot=p;break}}
    if(spot){c.flankT=s.time;go.flank=1;go.fx=spot[0];go.fy=spot[1];go.ex=pin.ex;go.ey=pin.ey;go.need=true;go.arr=false;mode(go,'flank');s.tally.flank++;bark(s,lead(s,go),'Flank')}}}}
}
const lead=(s,t)=>{for(const i of t.units){const u=s.units[i];if(u.alive&&u.act!=='down')return u}return null}
// --- what a team can see and how it feels
let _best,_bd,_tm
function spy(e){if(e.act==='down')return;const dx=e.x-_tm.mx,dy=e.y-_tm.my;let d=sqrt(dx*dx+dy*dy);if(d>44||d-1>=_bd)return;const v=sight(_tm.mx,_tm.my,e.x,e.y)||TYPES[e.type].air;if(!v)d+=14;if(d<_bd){_bd=d;_best=e;_tm.see=!!v}}
function look(s,t,T){
 let n=0,x=0,y=0,sup=0,lag=0;for(const id of t.units){const u=s.units[id];if(!u.alive||u.act==='down')continue;n++;x+=u.x;y+=u.y;sup+=u.sup;lag+=min(12,hypot(u.x-u.tx,u.y-u.ty))}
 t.n=n;if(!n)return;t.mx=x/n;t.my=y/n;t.sup=sup/n;t.lag=lag/n
 _tm=t;_best=null;_bd=60;t.see=false;near(s,t.mx,t.my,44,spy,1-s.units[t.units[0]].team)
 if(_best){t.thr=hypot(_best.x-t.mx,_best.y-t.my);t.ex=_best.x;t.ey=_best.y;if(t.see)t.seen=s.time}else t.thr=99
 // a team that is getting nowhere starts again from where its men are
 if(t.mode==='go'||t.mode==='flank'){if(hypot(t.x-t.px,t.y-t.py)>2){t.px=t.x;t.py=t.y;t.still=0}else if((t.still+=THINK*F.DT)>4.5){t.still=0;let b=null,bd=1e9;for(const id of t.units){const u=s.units[id];if(!u.alive||u.act==='down')continue;const d=hypot(u.x-t.mx,u.y-t.my);if(d<bd){bd=d;b=u}}t.x=b.x;t.y=b.y;t.need=true;if(hypot(t.x-t.sx,t.y-t.sy)<3)for(const id of t.units)s.units[id].slip=s.time+3;t.sx=t.x;t.sy=t.y}}else t.still=0
 t.shy=t.sup>.5?t.shy+THINK*F.DT:max(0,t.shy-THINK*F.DT*.5)
}
// where the danger is, or failing that the way the squad is facing
const danger=(c,t)=>t.thr<60?[t.ex,t.ey]:[t.mx+cos(c.face)*50,t.my+sin(c.face)*50]
function fireTeam(s,c,t,T){
 const contact=t.thr<T.range*1.04&&(t.see||s.time-t.seen<1.5)||t.sup>.6&&t.thr<38,run=c.order==='retreat'
 firstAid(s,c,t)
 if(contact&&t.mode!=='flank'&&!(run&&!t.wait))grenade(s,c,t)
 if(t.wait&&s.time>t.wait){t.wait=0;mode(t,'go')}
 if(run&&!t.wait){if(t.path.length||t.need)mode(t,'go');else arrive(t)}
 const standoff=c.chase>=0?14:5
 switch(t.mode){
 case 'go':
  if(!t.path.length&&!t.need){arrive(t);dig(s,t,...danger(c,t));break}
  if(contact&&!run){mode(t,'fire');t.t=-rnd(s)*1.5;const [ex,ey]=danger(c,t);apart(s,t);dig(s,t,ex,ey);break}
  t.rest=!run&&(c.left>t.left+9||crowded(s,t))?1:0;if(!run&&t.left>12)apart(s,t,.2)
  t.quiet=0;break
 case 'fire':{
  if(t.wait)break
  if(!contact){t.quiet+=THINK*F.DT;if(t.quiet>1){t.quiet=0;t.flank=0;if(t.fx!=null&&hypot(t.x-t.gx,t.y-t.gy)>4&&!t.path.length)t.need=true;mode(t,'go')}break}
  t.quiet=0;if(c.chase<0&&!t.path.length&&!t.need){arrive(t);break}
  // is it this team's turn? Half may run at once, the rest shoot. A pinned team waits its turn, but the order stands: after a while it goes anyway
  const close=t.thr<standoff&&t.see,shy=t.sup>.6;if(close||!t.path.length)break
  if(t.t<1.8+hash(t.id+floor(s.time/3))*1.4||c.going>=max(1,ceil(c.live*.5)))break
  if((shy||t.thr<11&&t.see)&&t.t<(c.chase>=0?9:6))break
  leap(s,c,t);break}
 case 'bound':if(t.lag<1.8||t.t>4.2){mode(t,'fire');c.going--}break
 case 'flank':
  if(t.need)break
  if(!t.path.length||t.thr<16&&t.see&&t.t>2||t.t>14){mode(t,'fire');t.t=-3;t.flank=0;dig(s,t,...danger(c,t));t.need=true;t.off=s.time}break
 case 'hold':
  // dug in: look again for better cover when the danger moves
  if(t.t>2.4){t.t=rnd(s)*.8;const [ex,ey]=danger(c,t),a=atan2(ey-t.my,ex-t.mx);if(abs(wrap(a-t.face))>.7){t.face=a;shape(s,t);dig(s,t,ex,ey)}else for(const id of t.units){const u=s.units[id];if(!u.alive||u.act||u.aid>=0||u.cp>=0&&covered2(u,ex,ey))continue;const i=findCover(s,t.x+u.ox,t.y+u.oy,ex,ey);if(i>=0)take(s,u,i);else{freeSpot(s,u);[u.tx,u.ty]=openSpot(t.x+u.ox,t.y+u.oy,1.6,true)}}}
 }
 // set each man's pace and what he watches
 const [ex,ey]=danger(c,t),mv=t.mode==='go'||t.mode==='flank',v=run?1.2:t.mode==='flank'?1.12:t.mode==='bound'?1.08:t.mode==='go'?(t.thr>50?1.2:1):.85
 if(mv&&abs(wrap(t.face-t.off2||0))>.4){t.off2=t.face;shape(s,t)}
 for(const id of t.units){const u=s.units[id];if(!u.alive||u.act==='down')continue
  if(mv&&u.aid<0){if(u.cp>=0)freeSpot(s,u);u.tx=t.x+u.ox;u.ty=t.y+u.oy}
  u.look=atan2(ey-u.y,ex-u.x)
  if(u.aid<0){u.v=v
   // stuck behind something: find a way round
   unstick(s,u)}
  // caught in the open under fire: get down for a moment
  if(!u.act&&!u.cover&&!run&&u.aid<0&&u.sup>(t.mode==='bound'||t.mode==='flank'?1:.55)&&u.low<s.time-2.5){u.low=s.time+1.6+rnd(s)*1.6;setAct(u,'prone');s.tally.prone++}}
}
const covered2=(u,x,y)=>{const dx=x-u.x,dy=y-u.y,d=hypot(dx,dy)||1;return (dx*SPOT.nx[u.cp]+dy*SPOT.ny[u.cp])/d>.2}
function arrive(t){t.arr=true;t.left=0;t.path=[];mode(t,'hold');t.t=9}
// the next rush: up to 13 m along the lane, each man to his own piece of cover
function leap(s,c,t){
 const [ex,ey]=danger(c,t);advance(t,min(13,max(4,t.left)));t.left=lengthOf(t);apart(s,t)
 shape(s,t);const got=dig(s,t,ex,ey);mode(t,'bound');c.going++;s.tally.bound++
 if(got<t.n*.5&&t.thr>12)smoke(s,c,t);else if(rnd(s)<.3)bark(s,lead(s,t),'Moving')
}
function grenade(s,c,t){
 if((t.gren-=THINK*F.DT)>0)return;t.gren=.8
 for(const id of t.units){const u=s.units[id];if(!u.alive||u.act||u.nades<1||u.aid>=0||u.vx*u.vx+u.vy*u.vy>2)continue
  let g=null,gd=17.5;near(s,u.x,u.y,17,e=>{if(TYPES[e.type].air||e.act==='down')return;const d=hypot(e.x-u.x,e.y-u.y);if(d<6.5||d>=gd)return;if(TYPES[e.type].marine&&(covered(e,u.x,u.y)||!sight(u.x,u.y,e.x,e.y))||!TYPES[e.type].marine&&d<13){gd=d;g=e}},1-u.team)
  if(!g)continue;let ours=0;near(s,g.x,g.y,5,e=>{if(hypot(e.x-g.x,e.y-g.y)<4.6)ours++},u.team);if(ours)continue
  u.nades--;t.gren=5+rnd(s)*4;throwAt(s,u,g.x,g.y,false);bark(s,u,'Grenade');return}
}
// a man down: the nearest mate who is free goes for him
function firstAid(s,c,t){
 for(const id of t.units){const d=s.units[id];if(!d.alive||d.act!=='down'||d.by>=0)continue
  let best=null,bd=24;for(const j of t.units){const u=s.units[j];if(!u.alive||u.act&&u.act!=='prone'||u.aid>=0||u.busy)continue;const q=hypot(u.x-d.x,u.y-d.y);if(q<bd){bd=q;best=u}}
  if(best&&t.n>1){best.aid=d.id;best.aidT=0;d.by=best.id;freeSpot(s,best);bark(s,d,'Medic')}return}
}
function perish(s,u){u.alive=false;u.hp=0;u.dead=1;u.kx=-cos(u.h);u.ky=-sin(u.h);u.kp=.1;const m=u.by>=0?s.units[u.by]:null;if(m){m.aid=-1;if(m.act==='drag')setAct(m,'')}s.events.push({type:'death',x:u.x,y:u.y,k:TYPES[u.type].scale,team:u.team,id:u.id})}
// --- one man, every step: finishing what he is in the middle of
function man(s,u){
 if(u.act==='down'){const m=u.by>=0?s.units[u.by]:null;if(m&&(!m.alive||m.aid!==u.id))u.by=-1;if(u.actT>17&&u.by<0||u.actT>30)perish(s,u);return}
 if(u.act==='throw'){u.v=0;if(u.busy&&u.actT>.5){lob(s,u,u.fx,u.fy,u.busy===2);if(u.busy===1)s.tally.throw++;u.busy=0}if(u.actT>1.05)setAct(u,'');return}
 if(u.busy)u.busy=0
 if(u.act==='prone'){u.v=.2;if(s.time>u.low){setAct(u,'');u.sup=min(u.sup,.45)}return}
 if(u.aid<0)return
 const d=s.units[u.aid];if(!d.alive||d.act!=='down'){u.aid=-1;if(u.act==='drag')setAct(u,'');freeSpot(s,u);return}
 u.v=1.1;const q=hypot(d.x-u.x,d.y-u.y),t=s.teams[u.tm]
 if(u.aidT===0){u.tx=d.x;u.ty=d.y;if(q<2.4){ // there: drag him back behind something if there is shooting, otherwise see to him where he lies
   let i=-1;const hot=t.thr<34;if(hot){const l=hypot(d.x-t.ex,d.y-t.ey)||1;i=findCover(s,d.x+(d.x-t.ex)/l*6,d.y+(d.y-t.ey)/l*6,t.ex,t.ey,10);if(i>=0){take(s,u,i)}else{const p=openSpot(d.x+(d.x-t.ex)/l*8,d.y+(d.y-t.ey)/l*8,1.6);u.tx=p[0];u.ty=p[1]}}
   if(hot){setAct(u,'drag');s.tally.drag++;u.aidT=-s.time}else{u.aidT=s.time}}}
 else if(u.aidT<0){u.v=.4;if(hypot(u.tx-u.x,u.ty-u.y)<1.2||s.time+u.aidT>7){setAct(u,'');u.aidT=s.time}}
 else{u.tx=u.x;u.ty=u.y;if(s.time-u.aidT>3.2){setAct(d,'');d.hp=d.max*.55;d.by=-1;d.tx=d.x;d.ty=d.y;s.tally.saved++;u.aid=-1;u.aidT=0;freeSpot(s,u)}}
}
// --- the anchor each step: the team follows it
function roll(s,c,t,T,dt){
 if(T.marine?t.mode!=='go'&&t.mode!=='flank':t.mode!=='go')return
 if(!t.path.length||t.need&&t.path.length<2)return
 const carrot=T.marine?7:T.r+4.5
 advance(t,T.speed*dt*.96*(t.lag>carrot?0:t.lag>carrot*.6?.7:1)*(t.rest?.7:1)*(t.slow||1)*(t.thr>50?1.18:1));t.left=max(0,t.left-T.speed*dt*.8)
}
// --- vehicles, each by its role
const roleOf=T=>T.air?'air':T.tool==='claw'?'claw':T.aura?'help':T.type==='Artillery'||T.lob?'gun':'line'
function vehicle(s,c,t,T,u){
 const role=roleOf(T),run=c.order==='retreat',R=T.range,[ex,ey]=danger(c,t),d=t.thr,ux=(ex-u.x)/(hypot(ex-u.x,ey-u.y)||1),uy=(ey-u.y)/(hypot(ex-u.x,ey-u.y)||1),hurtBad=u.hp<u.max*.36
 const shooting=u.target!==-1;u.v=d>50?1.2:1;t.slow=1;u.look=d<60||shooting?(shooting&&u.target===-2?atan2(-u.y,s.bases[1-u.team].x-u.x):atan2(ey-u.y,ex-u.x)):99
 if(!t.path.length&&!t.need&&t.mode==='go'){t.arr=true;t.mode='hold';t.left=0;t.x=t.gx;t.y=t.gy}
 if(t.mode==='hold'&&!t.arr)t.mode='go'
 let x=t.x,y=t.y
 if(run){u.tx=x;u.ty=y;u.v=1.12;unstick(s,u);return}
 // badly hurt: back out of the line for a while, front to the enemy, then come back to the order
 if(hurtBad&&d<R*1.1&&role!=='claw'&&s.time-t.off>16){t.off=s.time;const p=openSpot(u.x-ux*17,u.y-uy*17,T.r+1.5);t.bx=p[0];t.by=p[1];s.tally.back++}
 if(s.time-t.off<6.5&&t.bx!=null){u.tx=t.bx;u.ty=t.by;t.mode=t.arr?'hold':'stop';unstick(s,u);return}
 let stop=false
 if(role==='line'){
  // fight from a little inside its own range; close in only as far as the order asks
  stop=t.see&&d<R*.78&&!t.arr;if(c.chase>=0&&d<R*.7&&t.see)stop=true;if(stop)t.pat+=THINK*F.DT;else t.pat=max(0,t.pat-.1)
  if(t.pat>9){stop=false;t.slow=.45;if(t.pat>15)t.pat=0}
  if(d<min(11,R*.4)&&t.see){x=u.x-ux*7;y=u.y-uy*7;stop=true}
  else if(stop){x=u.x;y=u.y}
 }else if(role==='gun'){
  // stay a long way back, and move after every few shots
  stop=shooting&&!t.arr
  if(u.shots-t.shots>=2){t.shots=u.shots;t.side=-t.side;const k=6+rnd(s)*5,p=openSpot(u.x-uy*t.side*k-ux*2,u.y+ux*t.side*k-uy*2,T.r+1.5);t.jx=p[0];t.jy=p[1];t.jt=s.time+4;s.tally.scoot++}
  if(d<19){const p=openSpot(u.x-ux*13,u.y-uy*13,T.r+1.5);x=p[0];y=p[1];stop=true}
  else if(t.jt>s.time){x=t.jx;y=t.jy}else if(stop){x=u.x;y=u.y}
 }else if(role==='claw'){
  // go for whatever is in reach, softest first, but come back to where the squad was sent
  const e=u.target>=0?s.units[u.target]:null,leash=c.order==='hold'?22:34
  if(e&&hypot(e.x-t.x,e.y-t.y)<leash){x=e.x;y=e.y;u.v=1.25;stop=true;u.look=atan2(e.y-u.y,e.x-u.x)}
 }else if(role==='help'){
  // beside whoever is having the worst of it, on the safe side of them
  let best=null,bv=-1e9;for(const o of s.cohorts){if(o.team!==c.team||!o.alive||o===c||TYPES[o.kind].air||TYPES[o.kind].aura)continue;const q=min(hypot(o.mx-t.x,o.my-t.y),hypot(o.mx-t.gx,o.my-t.gy),hypot(o.mx-u.x,o.my-u.y));if(q>38)continue;const v=(1-o.hp)*20+(o.threat<40?14:0)-q*.6-(t.k%2&&o.idx%2?3:0);if(v>bv){bv=v;best=o}}
  if(best&&(best.threat<45||t.arr)){const q=hypot(best.tx-best.mx,best.ty-best.my)||1,w=(t.k-(c.teams.length-1)/2)*(T.r*2+3.5)+(hash(t.id)-.5)*3,bx=(best.tx-best.mx)/q,by=(best.ty-best.my)/q;const p=openSpot(best.mx-bx*(7+t.k%2*5)-by*w,best.my-by*(7+t.k%2*5)+bx*w,T.r+1.5);x=p[0];y=p[1];if(!t.arr&&best.threat<40&&hypot(x-u.x,y-u.y)<30)stop=true;if(stop)t.pat=0}
  else if(t.see&&d<R*.8){stop=true;x=u.x;y=u.y}
 }else{
  // flyers circle, and come in from the side or behind
  const e=u.target>=0?s.units[u.target]:null;t.w=(t.w??hash(t.id)*6.28)+t.side*.055*T.speed/8
  if(e&&hypot(e.x-t.x,e.y-t.y)<(t.arr?26:36)){const back=TYPES[e.type].marine?t.w:e.h+PI+sin(t.w)*1.1,r=R*(T.type==='Drones'?.55:.72);x=e.x+cos(back)*r;y=e.y+sin(back)*r;stop=!t.arr}
  else if(t.arr||shooting){const r=T.type==='Drones'?9:5;x+=cos(t.w+t.k*2.1)*r;y+=sin(t.w+t.k*2.1)*r}
  u.v=.95
 }
 // the order stands: the anchor waits while it fights, but not for ever
 if(stop){if(role!=='line')t.pat+=THINK*F.DT;if(role!=='line'&&t.pat>14){t.pat=-4;stop=false}}else if(role!=='line')t.pat=max(0,t.pat-THINK*F.DT)
 if(!t.arr){const m=stop?'stop':'go';if(m==='go'&&t.mode==='stop'&&hypot(u.x-t.x,u.y-t.y)>12){t.x=u.x;t.y=u.y;t.need=true}t.mode=m}
 u.tx=x;u.ty=y;if(!T.air)unstick(s,u)
}
// wanting to be elsewhere and getting nowhere: work out a way round of its own
function unstick(s,u){if(++u.stuck<5)return;u.stuck=0;const got=hypot(u.x-u.lx,u.y-u.ly);u.lx=u.x;u.ly=u.y
 if(!u.act&&!TYPES[u.type].air&&got<1.6&&hypot(u.tx-u.x,u.ty-u.y)>4){u.rp=route(u.x,u.y,u.tx,u.ty);u.rpT=s.time+6}}

// --- the two generals. They give orders to whole squads, through the same order() a player uses
const alive=(s,t)=>s.cohorts.filter(c=>c.team===t&&c.alive)
const force=(s,t,x,y,r)=>{let v=0;for(const c of s.cohorts)if(c.team===t&&c.alive){const d=hypot(c.mx-x,c.my-y);if(d<r)v+=c.value*(d<r*.6?1:.6)}return v}
function generals(s){
 for(const c of s.cohorts)if(c.alive&&c.broken&&(c.team||s.auto)&&c.order!=='retreat'){c.broken=false;c.n0=max(2,c.alive)}
 if(s.tick%30===1)defend(s);if(s.auto&&s.tick%30===16)assault(s)
}
const reachOf=c=>TYPES[c.kind].range
// The defender's standing orders: Hold stays put, Counter holds until the enemy is close or the beacon is hit, Hunt goes out from the start.
// On top of that: hit the attackers who are on their own, pull back a squad that is losing, and turn to meet a flank.
function defend(s){
 const bc=s.bases[1],foes=alive(s,0),ours=alive(s,1);if(!foes.length)return
 const prey=c=>{let best=null,bv=1e9;for(const e of foes){const d=hypot(e.mx-c.mx,e.my-c.my),near=force(s,0,e.mx,e.my,34),friends=ours.filter(o=>o!==c&&o.chase===e.id).length;const v=d*.8+near*.9-friends*16+(TYPES[e.kind].marine?0:-6)+(c.chase===e.id?-14:0)-hot(e);if(v<bv){bv=v;best=e}}return best}
 const hot=e=>max(0,46-hypot(e.mx-bc.x,e.my-bc.y))*.8
 for(const c of ours){if(c.broken)continue
  const home=hypot(c.mx-bc.x,c.my-bc.y),R=reachOf(c),them=force(s,0,c.mx,c.my,46),us=force(s,1,c.mx,c.my,46)
  // losing: back to the beacon, once in a while, to stand with the others
  if(c.alive<c.n0*.55&&them>us*1.4&&home>27&&s.time-c.backT>40){c.backT=s.time;c.trig=false;const a=atan2(c.my-bc.y,c.mx-bc.x);order(s,c.id,'retreat',bc.x+cos(a)*17,bc.y+sin(a)*17);c.hx=c.gx;c.hy=c.gy;continue}
  if(s.time-c.backT<14)continue
  if(!c.trig&&(c.stance===2||c.stance===1&&(c.threat<40||bc.hp<bc.maxHp)))c.trig=true
  // nobody sits still while the beacon is shelled from out of reach: squads with no enemy in range go and stop it, one squad at a time
  if(!c.trig&&bc.flash<1.5&&s.time>8&&c.threat>R*1.05&&s.time-s.sally>(bc.hp<bc.maxHp*.8?3:11)){c.trig=true;c.sent=s.time;s.sally=s.time}
  if(c.trig){
   // a sally from a Hold squad goes home once the shelling stops
   if(c.stance===0&&bc.flash>9&&s.time-(c.sent||0)>12&&c.threat>45){c.trig=false;order(s,c.id,'advance',c.hx,c.hy);continue}
   const e=prey(c);if(e&&c.chase!==e.id&&(c.chase<0||s.time-c.since>5))order(s,c.id,'advance',round(e.mx),round(e.my),e.id);continue}
  // idle while the enemy closes on the beacon or on a neighbour from another side: shift to meet them, staying near the beacon
  if(c.threat>max(R*1.1,27)&&s.time-c.shiftT>8){
   let worst=null,wv=0;for(const e of foes){const d=hypot(e.mx-bc.x,e.my-bc.y),v=(70-d)*(e.value/12);if(d<70&&v>wv){wv=v;worst=e}}
   if(worst){const a=atan2(worst.my-bc.y,worst.mx-bc.x),k=TYPES[c.kind].type==='Artillery'?-9:15,off=(c.idx%3-1)*.45,[x,y]=openSpot(bc.x+cos(a+off)*k,bc.y+sin(a+off)*k,4);if(hypot(x-c.gx,y-c.gy)>13){c.shiftT=s.time;order(s,c.id,'advance',round(x),round(y))}}
   else if(hypot(c.mx-c.hx,c.my-c.hy)>12&&c.order==='hold'||c.arrived&&hypot(c.gx-c.hx,c.gy-c.hy)>12&&s.time-c.shiftT>16){c.shiftT=s.time;order(s,c.id,'advance',c.hx,c.hy)}
  }
 }
}
// The attacking general: find the thinnest part of the line, bring the weight there while one squad pins the other side, then go for the beacon.
function assault(s){
 const bc=s.bases[1],foes=alive(s,1),ours=alive(s,0);if(!ours.length)return
 let g=s.gen
 const lanes=[-50,-25,0,25,50],weight=y=>{let v=0;for(const e of foes)v+=e.value*Math.exp(-(((e.my-y)/20)**2))*(e.mx>10?1:.6);return v}
 if(!g){
  const w=lanes.map((y,i)=>weight(y)+(rnd(s)-.5)*9+abs(y)*.05),i=w.indexOf(min(...w));const y=lanes[i];g=s.gen={y,pin:y>0?-34:y<0?34:(rnd(s)<.5?-40:40),push:false,t:0,all:false}}
 const main=ours.filter(c=>role(c,g)!=='pin'),there=main.filter(c=>c.arrived&&c.order!=='retreat'||c.threat<34).length
 if(!g.push&&s.time>12&&(there>=main.length*.7||s.time>46)){g.push=true;g.t=s.time}
 const sum=l=>l.reduce((a,c)=>a+c.value,0),us=sum(ours),them=sum(foes);g.all=s.time>125||us<16||them<us*.7
 for(const c of ours){if(c.broken)continue
  const T=TYPES[c.kind],r=role(c,g),R=T.range,odds=force(s,1,c.mx,c.my,44)/(force(s,0,c.mx,c.my,44)||1)
  // a squad that is being cut up drops back to the others, then comes again
  if(!g.all&&c.alive<c.n0*.5&&odds>2&&s.time-c.backT>45){c.backT=s.time;order(s,c.id,'advance',round(max(-90,c.mx-34)),round(c.my+(g.y-c.my)*.5));continue}
  if(s.time-c.backT<13)continue
  if(c.chase>=0){const e=s.cohorts[c.chase];if(e&&e.alive&&s.time-c.since<14)continue}
  let x,y,chase=-1
  // the pinning squad and the flyers go in just behind the main weight, not before it
  if(!g.push||(r==='pin'||T.air)&&s.time<g.t+7){
   const back=T.air?-24:{main:0,pin:-24,gun:-26,help:-13}[r];x=34+back;y=r==='pin'?g.pin:g.y+(c.idx%3-1)*9
  }else if(r==='gun'){ // artillery: within reach of the beacon or the nearest enemy, no closer
   x=max(20,bc.x-R*.86);y=clamp(g.y*.6,-46,46)
  }else{
   // take on whoever is in the way; otherwise the beacon
   let e=null,bv=1e9;for(const f of foes){const d=hypot(f.mx-c.mx,f.my-c.my),v=d+(f.mx<c.mx-20?30:0)+f.value*.4-(f.hp<.6?8:0);if(v<bv){bv=v;e=f}}
   if(e&&(bv<(g.all?27:46)||them>us*.75&&bv<62)&&r!=='help'&&!(s.time>185)){x=round(e.mx);y=round(e.my);chase=e.id}
   else{const a=atan2(c.my-bc.y,c.mx-bc.x);x=bc.x+cos(a)*(r==='help'?26:15);y=bc.y+sin(a)*(r==='help'?26:15)}
  }
  x=round(x);y=round(y)
  if(chase>=0?c.chase!==chase:hypot(c.gx-x,c.gy-y)>11||c.chase>=0)if(s.time-c.since>4||s.time<2)order(s,c.id,'advance',x,y,chase)
 }
}
function role(c,g){const T=TYPES[c.kind];if(T.marine){const side=[-1,1,0][c.idx];return g.y===0?(c.idx===(g.pin<0?0:1)?'pin':'main'):(side!==0&&side!==Math.sign(g.y)?'pin':'main')}const r=roleOf(T);return r==='gun'?'gun':r==='help'&&!g.all?'help':'main'}
