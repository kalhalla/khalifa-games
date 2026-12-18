// Uruk Arena: shared fixed-step simulation. No rendering, no DOM, no Three.js.
// State is plain data so it can be tested in Node and sent over a network later.
export const C={W:47,H:26.4,HZ:60,DT:1/60,SHELL:30.7,RANGE:16,ASSIST:.11,DASH_CD:3.28,DASH_T:.2,DASH_V:23,DASH_SAFE:.36,
 VS_TIME:70,COOP_TIME:95,PACK:34,PACK_RESPAWN:14,CRATE_HP:3,REVIVE_R:6,REVIVE_T:1.8,REVIVE_HP:64,
 MORTAR_T:1.78,MORTAR_R:3,MORTAR_DMG:34,MORTAR_CD:4.6,WINS:2,MAX_ROUNDS:7,INTRO:2.4,OUTRO:3.2,STRIDE:3.52,MEK:.52,LEAD:.7}
export const KINDS={
 pilot:{hp:120,speed:5.6,r:1.5,dmg:21,fire:.944,scale:1,turn:3.8,range:11},
 light:{hp:76,speed:5.1,r:1.25,dmg:13,fire:1.3,scale:.82,turn:2.6,range:9},
 guard:{hp:160,speed:3.7,r:1.65,dmg:18,fire:1.15,scale:1.08,turn:2.2,range:12},
 boss:{hp:600,speed:2.3,r:2.6,dmg:27,fire:1.6,scale:1.7,turn:1.6,range:14}}
export const NAMES=['Gilgamek','Enkidu','Humbaba','Ishtar']
export const TEAMS=['Dawn','Ember']
export const WAVES=[
 {name:'The Outriders',foes:['light','light']},
 {name:'Copper Guard',foes:['light','light','guard']},
 {name:'The Bull of Heaven',foes:['guard','guard','boss']}]
export const MODES={
 coop:{label:'Co-op',seats:2,teams:[0,0]},
 duel:{label:'Duel',seats:2,teams:[0,1]},
 squad:{label:'Squad battle',seats:4,teams:[0,0,1,1]}}
const CRATES=[[-15.5,0,1.1,1.9],[15.5,0,1.1,1.9],[-7.5,6.4,1.7,1.1],[7.5,-6.4,1.7,1.1],[-7.5,-6.4,1.7,1.1],[7.5,6.4,1.7,1.1],[0,9.6,1.1,1.5],[0,-9.6,1.1,1.5]]
const {sin,cos,atan2,hypot,min,max,abs,PI,sqrt}=Math
const wrap=a=>atan2(sin(a),cos(a)),clamp=(v,a,b)=>max(a,min(b,v))
function rnd(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}

// seats: one entry per seat of the mode, 'human' or 'bot'
export function createMatch({mode='coop',seats=[],seed=1}={}){
 const m=MODES[mode]
 const s={mode,seed:seed>>>0||1,tick:0,phase:'intro',phaseT:C.INTRO,timer:0,round:1,wave:0,score:[0,0],
  pilots:[],shots:[],crates:[],mortars:[],pack:{x:0,y:0,alive:true,t:0},events:[],nextId:1,result:null,banner:'',last:null}
 for(let i=0;i<m.seats;i++)s.pilots.push(makePilot(s,'pilot',m.teams[i],i,seats[i]==='human'?'human':'bot',NAMES[i]))
 startRound(s)
 return s
}
function makePilot(s,kind,team,slot,ctrl,name){
 const k=KINDS[kind]
 return {id:s.nextId++,kind,team,slot,ctrl,name,x:0,y:0,vx:0,vy:0,heading:0,turret:0,hp:k.hp,maxHp:k.hp,alive:true,
  cool:0,dashCd:0,dashT:0,dashX:0,dashY:0,safe:0,prevDash:false,target:0,phase:slot*.34,walk:0,kick:9,flash:9,revive:0,downT:0,
  strafe:1,strafeT:0,seen:0,mortar:C.MORTAR_CD*.6,st:{dmg:0,hits:0,shots:0,kills:0,downs:0,revives:0,taken:0}}
}
function startRound(s){
 const m=MODES[s.mode]
 s.shots.length=0;s.mortars.length=0
 s.crates=CRATES.map(([x,y,hw,hh],i)=>({id:i,x,y,hw,hh,hp:C.CRATE_HP}))
 s.pack={x:0,y:0,alive:true,t:0}
 s.pilots=s.pilots.filter(p=>p.kind==='pilot')
 const per=[0,0]
 for(const p of s.pilots){
  const n=s.pilots.filter(q=>q.team===p.team).length,i=per[p.team]++
  const side=s.mode==='coop'?-1:(p.team?1:-1)
  place(p,side*19.6,n===1?(s.mode==='duel'?0:0):(i?-4.6:4.6),side<0?0:PI)
  if(s.mode==='duel')p.y=side*-3.2
 }
 if(s.mode==='coop'){
  const w=WAVES[s.wave],n=w.foes.length
  w.foes.forEach((kind,i)=>{
   const p=makePilot(s,kind,1,10+i,'npc',kind==='boss'?'Bull of Heaven':kind==='guard'?'Guard':'Outrider')
   place(p,kind==='boss'?17:19.5-(i%2)*2.5,kind==='boss'?0:(i-(n-1)/2)*(kind==='boss'?0:7.5)*(n===3&&w.foes[2]==='boss'?1.25:1),PI)
   p.cool=1+i*.4;s.pilots.push(p)
  })
  s.timer=C.COOP_TIME;s.banner='Wave '+(s.wave+1)+' · '+w.name
 }else{s.timer=C.VS_TIME;s.banner='Round '+s.round}
 s.phase='intro';s.phaseT=C.INTRO
 s.events.push({type:'round',banner:s.banner})
}
function place(p,x,y,a){
 const k=KINDS[p.kind]
 Object.assign(p,{x,y,vx:0,vy:0,heading:a,turret:a,hp:k.hp,alive:true,cool:.5,dashCd:0,dashT:0,safe:0,revive:0,downT:0,kick:9,flash:9,walk:0,target:0})
}
const foes=(s,p)=>s.pilots.filter(q=>q.team!==p.team&&q.alive)
const mates=(s,p)=>s.pilots.filter(q=>q.team===p.team&&q!==p)

// --- geometry
function segCircle(ax,ay,bx,by,cx,cy,r){
 const dx=bx-ax,dy=by-ay,fx=ax-cx,fy=ay-cy,a=dx*dx+dy*dy,b=2*(fx*dx+fy*dy),c=fx*fx+fy*fy-r*r
 if(c<=0)return 0
 const d=b*b-4*a*c;if(d<0||a<1e-9)return -1
 const t=(-b-sqrt(d))/(2*a);return t>=0&&t<=1?t:-1
}
function segBox(ax,ay,bx,by,c,pad=0){
 let t0=0,t1=1;const dx=bx-ax,dy=by-ay
 for(const [p,d,lo,hi] of [[ax,dx,c.x-c.hw-pad,c.x+c.hw+pad],[ay,dy,c.y-c.hh-pad,c.y+c.hh+pad]]){
  if(abs(d)<1e-9){if(p<lo||p>hi)return -1}
  else{let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=max(t0,u);t1=min(t1,v);if(t0>t1)return -1}
 }
 return t0
}
export function los(s,ax,ay,bx,by){
 for(const c of s.crates)if(c.hp>0&&segBox(ax,ay,bx,by,c,.15)>=0)return false
 return true
}

// --- one fixed step. inputs[slot]={x,y,fire,dash}, x right and y up in arena axes
export function step(s,inputs=[]){
 s.events.length=0;s.tick++
 const dt=C.DT,live=s.phase==='play'
 if(s.phase==='done')return s
 for(const p of s.pilots){
  p.kick+=dt;p.flash+=dt
  if(!p.alive){p.downT+=dt;reviveCheck(s,p,dt,live);continue}
  const inp=s.phase==='intro'?IDLE:(p.ctrl==='human'?(inputs[p.slot]||IDLE):think(s,p))
  drive(s,p,inp,dt,live)
 }
 collide(s)
 for(const p of s.pilots)if(p.alive&&p.kind==='boss'&&live)mortarAI(s,p,dt)
 shotsStep(s,dt,live);mortarStep(s,dt,live);packStep(s,dt,live)
 if(live){s.timer=max(0,s.timer-dt);judge(s)}
 else{
  s.phaseT-=dt
  if(s.phaseT<=0){
   if(s.phase==='intro'){s.phase='play';s.events.push({type:'go'})}
   else if(s.phase==='outro')advance(s)
  }
 }
 return s
}
const IDLE={x:0,y:0,fire:false,dash:false}
function drive(s,p,inp,dt,live){
 const k=KINDS[p.kind]
 let ix=inp.x||0,iy=inp.y||0;const il=hypot(ix,iy);if(il>1){ix/=il;iy/=il}
 p.cool=max(0,p.cool-dt);p.dashCd=max(0,p.dashCd-dt);p.safe=max(0,p.safe-dt)
 if(inp.dash&&!p.prevDash&&p.dashCd<=0&&live&&p.kind!=='boss'){
  const l=hypot(ix,iy);p.dashX=l>.2?ix/l:cos(p.heading);p.dashY=l>.2?iy/l:sin(p.heading)
  p.dashT=C.DASH_T;p.safe=C.DASH_SAFE;p.dashCd=C.DASH_CD;s.events.push({type:'dash',id:p.id,x:p.x,y:p.y})
 }
 p.prevDash=!!inp.dash
 if(p.dashT>0){p.dashT-=dt;p.vx=p.dashX*C.DASH_V;p.vy=p.dashY*C.DASH_V}
 else{
  const tx=ix*k.speed,ty=iy*k.speed,ax=tx-p.vx,ay=ty-p.vy,al=hypot(ax,ay),mx=34*dt
  if(al>mx){p.vx+=ax/al*mx;p.vy+=ay/al*mx}else{p.vx=tx;p.vy=ty}
 }
 p.x+=p.vx*dt;p.y+=p.vy*dt
 const sp=hypot(p.vx,p.vy)
 if(sp>.6)p.heading+=clamp(wrap(atan2(p.vy,p.vx)-p.heading),-7*dt,7*dt)
 p.walk+=(min(1,sp/k.speed)-p.walk)*min(1,dt*10)
 const before=Math.floor(p.phase*2)
 p.phase+=min(sp,k.speed*1.25)*dt/(C.STRIDE*C.MEK*k.scale)
 if(Math.floor(p.phase*2)!==before&&p.walk>.3)s.events.push({type:'step',id:p.id,x:p.x,y:p.y,side:before%2,scale:k.scale})
 // turret: prefer the nearest opponent with a clear line, keep the current one unless clearly beaten
 let best=null,score=1e9
 for(const q of foes(s,p)){
  const d=hypot(q.x-p.x,q.y-p.y)+(los(s,p.x,p.y,q.x,q.y)?0:60)-(q.id===p.target?2.5:0)
  if(d<score){score=d;best=q}
 }
 p.target=best?best.id:0;p.clear=!!best&&score<58
 let want=p.heading,rate=k.turn
 const lead=q=>{const d=hypot(q.x-p.x,q.y-p.y),t=d/C.SHELL*C.LEAD;return atan2(q.y+q.vy*t-p.y,q.x+q.vx*t-p.x)}
 if(typeof inp.aim==='number'&&isFinite(inp.aim)){
  // manual aim: the turret follows the pilot's crosshair, with a light pull onto an opponent it is nearly on
  want=inp.aim;rate=7;best=null;let near=1e9
  for(const q of foes(s,p)){
   const d=hypot(q.x-p.x,q.y-p.y);if(d>C.RANGE+reachOf(p)+KINDS[q.kind].r||!los(s,p.x,p.y,q.x,q.y))continue
   const a=lead(q),off=abs(wrap(a-inp.aim));if(off<max(C.ASSIST,Math.atan(KINDS[q.kind].r/d))&&off<near){near=off;want=a;best=q}
  }
  p.target=best?best.id:0;p.clear=!!best
 }else if(best)want=lead(best)
 p.aimErr=wrap(want-p.turret)
 p.turret=wrap(p.turret+clamp(p.aimErr,-rate*dt,rate*dt))
 if(inp.fire&&p.cool<=0&&live){
  p.cool=k.fire;p.kick=0;p.st.shots++
  const dx=cos(p.turret),dy=sin(p.turret),reach=reachOf(p)
  s.shots.push({id:s.nextId++,by:p.id,team:p.team,x:p.x,y:p.y,dx,dy,dmg:k.dmg,pend:reach,left:reach+C.RANGE,age:0,big:p.kind==='boss'})
  s.events.push({type:'fire',id:p.id,x:p.x+dx*reach,y:p.y+dy*reach,dx,dy,scale:k.scale})
 }
}
function collide(s){
 const hw=C.W/2,hh=C.H/2,ps=s.pilots.filter(p=>p.alive)
 for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
  const a=ps[i],b=ps[j],ra=KINDS[a.kind].r,rb=KINDS[b.kind].r
  let dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy),lim=ra+rb
  if(d<lim){if(d<1e-4){dx=1;dy=0;d=1}
   const push=(lim-d)/d,wa=rb/(ra+rb),wb=1-wa
   a.x-=dx*push*wa;a.y-=dy*push*wa;b.x+=dx*push*wb;b.y+=dy*push*wb}
 }
 for(const p of ps){
  const r=KINDS[p.kind].r
  for(const c of s.crates){if(c.hp<=0)continue
   const nx=clamp(p.x,c.x-c.hw,c.x+c.hw),ny=clamp(p.y,c.y-c.hh,c.y+c.hh)
   let dx=p.x-nx,dy=p.y-ny,d=hypot(dx,dy)
   if(d<r){
    if(d<1e-4){const ox=c.hw-abs(p.x-c.x),oy=c.hh-abs(p.y-c.y)
     if(ox<oy)p.x=c.x+Math.sign(p.x-c.x||1)*(c.hw+r);else p.y=c.y+Math.sign(p.y-c.y||1)*(c.hh+r)}
    else{p.x+=dx/d*(r-d);p.y+=dy/d*(r-d)}
   }
  }
  p.x=clamp(p.x,-hw+r,hw-r);p.y=clamp(p.y,-hh+r,hh-r)
 }
}
function hurt(s,p,dmg,by){
 dmg=min(dmg,p.hp);p.hp-=dmg;p.flash=0;p.st.taken+=dmg
 const a=by&&s.pilots.find(q=>q.id===by)
 if(a){a.st.dmg+=dmg}
 if(p.hp<=0){p.alive=false;p.hp=0;p.downT=0;p.revive=0;p.vx=p.vy=0;p.st.downs++;if(a)a.st.kills++
  s.events.push({type:'down',id:p.id,x:p.x,y:p.y,scale:KINDS[p.kind].scale})}
}
function shotsStep(s,dt,live){
 const hw=C.W/2,hh=C.H/2
 for(let i=s.shots.length-1;i>=0;i--){
  const b=s.shots[i],len=min(C.SHELL*dt+b.pend,b.left);b.pend=0;b.age+=dt;b.left-=len
  const ax=b.x,ay=b.y,bx=ax+b.dx*len,by=ay+b.dy*len
  let t=2,hit=null,what=''
  for(const p of s.pilots){
   if(!p.alive||p.team===b.team||p.safe>0)continue
   const u=segCircle(ax,ay,bx,by,p.x,p.y,KINDS[p.kind].r+.12)
   if(u>=0&&u<t){t=u;hit=p;what='pilot'}
  }
  for(const c of s.crates){if(c.hp<=0)continue
   const u=segBox(ax,ay,bx,by,c,.1);if(u>=0&&u<t){t=u;hit=c;what='crate'}
  }
  if(abs(bx)>hw+3||abs(by)>hh+3){
   const u=min(b.dx?((b.dx>0?hw+3:-hw-3)-ax)/(bx-ax):2,b.dy?((b.dy>0?hh+3:-hh-3)-ay)/(by-ay):2)
   if(u<t){t=max(0,u);hit=null;what='wall'}
  }
  if(t<=1){
   const x=ax+(bx-ax)*t,y=ay+(by-ay)*t
   if(what==='pilot'){
    const a=s.pilots.find(q=>q.id===b.by)
    if(live){if(a)a.st.hits++;hurt(s,hit,b.dmg,b.by)}
    s.events.push({type:'hit',x,y,id:hit.id,by:b.by,dmg:b.dmg,dx:b.dx,dy:b.dy,kill:!hit.alive,scale:KINDS[hit.kind].scale})
   }else if(what==='crate'){
    hit.hp--;s.events.push({type:hit.hp>0?'crate':'break',x,y,cx:hit.x,cy:hit.y,id:hit.id,hp:hit.hp})
   }else s.events.push({type:'wall',x,y})
   s.shots.splice(i,1)
  }else if(b.left<=1e-6){s.events.push({type:'fizz',x:bx,y:by});s.shots.splice(i,1)}
  else{b.x=bx;b.y=by}
 }
}
export const reachOf=p=>6.38*C.MEK*KINDS[p.kind].scale
// where this pilot's shell would end: an opponent, cover, or the limit of its range
export function aimPoint(s,p){
 const dx=cos(p.turret),dy=sin(p.turret),L=reachOf(p)+C.RANGE,bx=p.x+dx*L,by=p.y+dy*L;let t=1,hit=null
 for(const q of s.pilots){if(!q.alive||q.team===p.team)continue;const u=segCircle(p.x,p.y,bx,by,q.x,q.y,KINDS[q.kind].r+.12);if(u>=0&&u<t){t=u;hit='pilot'}}
 for(const c of s.crates){if(c.hp<=0)continue;const u=segBox(p.x,p.y,bx,by,c,.1);if(u>=0&&u<t){t=u;hit='crate'}}
 return {x:p.x+dx*L*t,y:p.y+dy*L*t,hit,d:L*t}
}
function mortarAI(s,p,dt){
 p.mortar-=dt;if(p.mortar>0)return
 p.mortar=C.MORTAR_CD
 const hw=C.W/2-1,hh=C.H/2-1,list=[]
 for(const q of foes(s,p)){
  list.push([q.x+q.vx*.9,q.y+q.vy*.9])
  const a=rnd(s)*2*PI,d=3.4+rnd(s)*2.6;list.push([q.x+cos(a)*d,q.y+sin(a)*d])
 }
 for(const [x,y] of list){
  const m={id:s.nextId++,x:clamp(x,-hw,hw),y:clamp(y,-hh,hh),r:C.MORTAR_R,t:C.MORTAR_T,by:p.id,team:p.team}
  s.mortars.push(m);s.events.push({type:'mark',id:m.id,x:m.x,y:m.y,r:m.r})
 }
 p.kick=0
}
function mortarStep(s,dt,live){
 for(let i=s.mortars.length-1;i>=0;i--){
  const m=s.mortars[i];m.t-=dt;if(m.t>0)continue
  let struck=0
  if(live)for(const p of s.pilots){
   if(!p.alive||p.team===m.team||p.safe>0)continue
   if(hypot(p.x-m.x,p.y-m.y)<m.r+KINDS[p.kind].r*.35){hurt(s,p,C.MORTAR_DMG,m.by);struck++}
  }
  s.events.push({type:'mortar',x:m.x,y:m.y,r:m.r,struck});s.mortars.splice(i,1)
 }
}
function packStep(s,dt,live){
 const k=s.pack
 if(!k.alive){k.t-=dt;if(k.t<=0&&live){k.alive=true;s.events.push({type:'packBack'})}return}
 if(!live)return
 for(const p of s.pilots){
  if(!p.alive||p.kind!=='pilot'||p.hp>=p.maxHp)continue
  if(hypot(p.x-k.x,p.y-k.y)<KINDS.pilot.r+1){
   const gain=min(C.PACK,p.maxHp-p.hp);p.hp+=gain;k.alive=false;k.t=C.PACK_RESPAWN
   s.events.push({type:'pack',id:p.id,x:k.x,y:k.y,gain});break
  }
 }
}
function reviveCheck(s,p,dt,live){
 if(s.mode!=='coop'||p.kind!=='pilot'||!live)return
 const near=mates(s,p).some(q=>q.alive&&hypot(q.x-p.x,q.y-p.y)<C.REVIVE_R)
 p.revive=near?p.revive+dt:max(0,p.revive-dt*1.5)
 if(p.revive>=C.REVIVE_T){
  p.alive=true;p.hp=C.REVIVE_HP;p.revive=0;p.safe=.8;p.cool=.4
  const m=mates(s,p).filter(q=>q.alive).sort((a,b)=>hypot(a.x-p.x,a.y-p.y)-hypot(b.x-p.x,b.y-p.y))[0]
  if(m)m.st.revives++
  s.events.push({type:'revive',id:p.id,x:p.x,y:p.y})
 }
}
const armour=(s,t)=>s.pilots.filter(p=>p.team===t&&p.alive).reduce((a,p)=>a+p.hp,0)
const standing=(s,t)=>s.pilots.some(p=>p.team===t&&p.alive)
function judge(s){
 const a=standing(s,0),b=standing(s,1)
 let end=null
 if(s.mode==='coop'){
  if(!a)end={win:1,why:'Both pilots down'}
  else if(!b)end={win:0,why:'Wave cleared'}
  else if(s.timer<=0)end={win:1,why:'Out of time'}
 }else{
  if(!a&&!b)end={win:-1,why:'Double knockout'}
  else if(!b)end={win:0,why:'Ember destroyed'}
  else if(!a)end={win:1,why:'Dawn destroyed'}
  else if(s.timer<=0){
   const x=armour(s,0),y=armour(s,1)
   end={win:x===y?-1:x>y?0:1,why:x===y?'Armour level':'Time · '+Math.round(max(x,y))+' armour to '+Math.round(min(x,y))}
  }
 }
 if(!end)return
 s.last=end;s.phase='outro';s.phaseT=C.OUTRO
 if(s.mode!=='coop'&&end.win>=0)s.score[end.win]++
 s.banner=s.mode==='coop'?(end.win===0?'Wave cleared':'Uruk has fallen'):(end.win<0?'Draw':TEAMS[end.win]+' takes the round')
 s.events.push({type:'end',win:end.win,why:end.why,banner:s.banner})
}
function advance(s){
 const e=s.last
 if(s.mode==='coop'){
  if(e.win===0&&s.wave<WAVES.length-1){s.wave++;return startRound(s)}
  s.result={win:e.win,why:e.win===0?'Uruk stands':e.why,title:e.win===0?'Uruk secured':'Uruk has fallen'}
 }else{
  const w=s.score[0]>=C.WINS?0:s.score[1]>=C.WINS?1:-1
  if(w<0&&s.round<C.MAX_ROUNDS){s.round++;return startRound(s)}
  const lead=w>=0?w:s.score[0]===s.score[1]?-1:s.score[0]>s.score[1]?0:1
  s.result={win:lead,why:s.score[0]+' – '+s.score[1],title:lead<0?'Match drawn':s.mode==='duel'?s.pilots.find(p=>p.team===lead).name+' wins':TEAMS[lead]+' wins'}
 }
 s.phase='done';s.events.push({type:'match',result:s.result})
}

// --- computer pilots: human-seat stand-ins and wave enemies use the same brain
function think(s,p){
 const k=KINDS[p.kind],out={x:0,y:0,fire:false,dash:false},npc=p.ctrl==='npc'
 const hw=C.W/2,hh=C.H/2,t=s.pilots.find(q=>q.id===p.target&&q.alive)
 p.strafeT-=C.DT
 if(p.strafeT<=0){p.strafeT=.9+rnd(s)*1.8;p.strafe=rnd(s)<.5?-1:1}
 let mx=0,my=0
 if(t){
  const dx=t.x-p.x,dy=t.y-p.y,d=hypot(dx,dy)||1,ux=dx/d,uy=dy/d
  const near=p.clear?clamp((d-k.range)/4,-1,1):.9
  mx+=ux*near+(-uy)*p.strafe*(p.clear?.85:.6);my+=uy*near+ux*p.strafe*(p.clear?.85:.6)
  out.fire=p.clear&&abs(p.aimErr)<.16&&d<C.RANGE+reachOf(p)+KINDS[t.kind].r-.4
 }
 if(!npc){
  const down=s.mode==='coop'&&mates(s,p).find(q=>!q.alive&&q.kind==='pilot')
  if(down){const dx=down.x-p.x,dy=down.y-p.y,d=hypot(dx,dy)||1;if(d>3.5){mx=dx/d*1.4;my=dy/d*1.4}else{mx*=.3;my*=.3}}
  else if(p.hp<p.maxHp*.45&&s.pack.alive){const dx=s.pack.x-p.x,dy=s.pack.y-p.y,d=hypot(dx,dy)||1;mx+=dx/d*1.6;my+=dy/d*1.6}
 }
 for(const q of mates(s,p)){if(!q.alive)continue
  const dx=p.x-q.x,dy=p.y-q.y,d=hypot(dx,dy)||1;if(d<5){mx+=dx/d*(5-d)*.35;my+=dy/d*(5-d)*.35}}
 for(const c of s.crates){if(c.hp<=0)continue
  const dx=p.x-c.x,dy=p.y-c.y,d=hypot(dx,dy)||1,lim=k.r+2.4;if(d<lim){mx+=dx/d*(lim-d)*.5;my+=dy/d*(lim-d)*.5}}
 const edge=3.2
 if(p.x<-hw+edge)mx+=(edge-(p.x+hw))*.6;if(p.x>hw-edge)mx-=(edge-(hw-p.x))*.6
 if(p.y<-hh+edge)my+=(edge-(p.y+hh))*.6;if(p.y>hh-edge)my-=(edge-(hh-p.y))*.6
 let danger=false
 for(const m of s.mortars){if(m.team===p.team)continue
  const dx=p.x-m.x,dy=p.y-m.y,d=hypot(dx,dy)||1,lim=m.r+k.r+.6
  if(d<lim){mx=dx/d*2.2+mx*.2;my=dy/d*2.2+my*.2;if(m.t<.42&&d<m.r+k.r*.35)danger=true}}
 if(!danger&&p.kind!=='guard'&&p.kind!=='boss')for(const b of s.shots){
  if(b.team===p.team||b.id<=p.seen)continue
  const rx=p.x-b.x,ry=p.y-b.y,along=rx*b.dx+ry*b.dy
  if(along<0||along>C.SHELL*.3)continue
  const side=rx*b.dy-ry*b.dx
  if(abs(side)<k.r+.25){p.seen=b.id
   if(rnd(s)<(npc?.22:.5)){danger=true;const sg=side>=0?1:-1;mx=b.dy*sg;my=-b.dx*sg}}
 }
 const l=hypot(mx,my);if(l>1){mx/=l;my/=l}
 out.x=mx;out.y=my;out.dash=danger&&p.dashCd<=0
 return out
}
