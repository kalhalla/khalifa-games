// Play across devices through the ice-relay Worker (see claude/ICE_RELAY.md). The relay only passes
// short messages between everyone in a room, so the host runs the match and sends small snapshots;
// guests send their stick and buttons. No message may exceed 600 characters.
import {createMatch,C,KINDS,NAMES} from './sim.mjs'
const RELAY='wss://ice-relay.calhalla.workers.dev',LIMIT=560
const local=location.protocol==='file:'||/^localhost$|^127\./.test(location.hostname)
export const netAvailable=/(^|\.)khalifa\.games$/.test(location.hostname)||local
const base=()=>{const q=new URLSearchParams(location.search).get('relay');return local&&q?q:RELAY}
export const newCode=()=>'GK'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random()*32|0]).join('')
const r2=v=>Math.round(v*100)/100
export function createNet(h){
 let ws=null,code='',alive=false
 return {
  get code(){return code},get open(){return alive},
  connect(c){code=c;try{ws=new WebSocket(base()+'/room/'+c)}catch{h.onClose&&h.onClose();return}
   ws.onopen=()=>{alive=true;h.onOpen&&h.onOpen()}
   ws.onclose=ws.onerror=()=>{if(alive||ws){alive=false;ws=null;h.onClose&&h.onClose()}}
   ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}
    if(m.t==='join')h.onJoin&&h.onJoin(m.id);else if(m.t==='leave')h.onLeave&&h.onLeave(m.id);else if(m.f)h.onMessage&&h.onMessage(m.f,m.d)}},
  send(o){if(!alive)return;const t=typeof o==='string'?o:JSON.stringify(o);if(t.length<=600)try{ws.send(t)}catch{}},
  close(){const w=ws;ws=null;alive=false;code='';if(w)try{w.close()}catch{}}}
}
const KIND=['pilot','light','guard','boss']
// host: one snapshot as a list of short messages
export function pack(s,events,paused){
 const out=[JSON.stringify(['g',s.tick,s.phase,r2(s.phaseT),r2(s.timer),s.round,s.wave,s.score[0],s.score[1],s.pack.alive?1:0,s.crates.map(c=>c.hp).join(''),paused?1:0])]
 const chunk=(tag,items)=>{let cur=[];const flush=()=>{if(cur.length){out.push(JSON.stringify([tag,s.tick,...cur]));cur=[]}}
  for(const it of items){cur.push(it);if(JSON.stringify(cur).length>LIMIT-90)flush()}flush()}
 chunk('u',s.pilots.map(p=>[p.id,KIND.indexOf(p.kind),p.team,p.slot,r2(p.x),r2(p.y),r2(p.heading),r2(p.turret),Math.round(p.hp*10)/10,(p.alive?1:0)|(p.dashT>0?2:0)|(p.safe>0?4:0),r2(p.dashCd),r2(p.phase%1000),r2(p.walk),r2(p.revive)]))
 if(s.shots.length)chunk('b',s.shots.map(b=>[b.id,r2(b.x),r2(b.y),r2(b.dx),r2(b.dy),b.team,b.big?1:0]))
 if(s.mortars.length)chunk('m',s.mortars.map(m=>[m.id,r2(m.x),r2(m.y),m.r,r2(m.t),m.team]))
 const ev=events.filter(e=>e.type!=='step').map(e=>{const o={};for(const k in e){const v=e[k];o[k]=typeof v==='number'?r2(v):v}return o})
 if(ev.length)chunk('e',ev)
 return out
}
export const packResult=s=>JSON.stringify(['r',s.result,s.pilots.filter(p=>p.kind==='pilot').map(p=>[p.slot,Math.round(p.st.dmg),p.st.hits,p.st.shots,p.st.kills,p.st.revives,Math.ceil(p.hp)])])
// guest: a state object shaped like the sim's, filled from snapshots
export function guestState(mode){
 const s=createMatch({mode,seed:1});s.pilots=[];s.events=[];s.shots=[];s.mortars=[];s.remote=true;s.paused=false;s.seen=0;return s
}
export function apply(s,m){
 const tag=m[0],ev=[]
 if(tag==='g'){[, s.tick,s.phase,s.phaseT,s.timer,s.round,s.wave,s.score[0],s.score[1]]=m;s.pack.alive=!!m[9];[...m[10]].forEach((d,i)=>{if(s.crates[i])s.crates[i].hp=+d});s.paused=!!m[11]
  if(s.tick>s.shotTick+6)s.shots=[];if(s.tick>s.mortarTick+6)s.mortars=[]}
 else if(tag==='u'){for(const a of m.slice(2)){
  let p=s.pilots.find(q=>q.id===a[0])
  if(!p){const kind=KIND[a[1]],k=KINDS[kind];p={id:a[0],kind,team:a[2],slot:a[3],name:kind==='pilot'?NAMES[a[3]]:kind,x:a[4],y:a[5],heading:a[6],turret:a[7],hp:a[8],maxHp:k.hp,alive:true,phase:a[11],walk:0,kick:9,flash:9,downT:9,dashT:0,safe:0,dashCd:0,revive:0,
   st:{dmg:0,hits:0,shots:0,kills:0,revives:0}};s.pilots.push(p)}
  const was=p.alive,ph=p.tp??a[11]
  if(a[8]<p.hp-.01)p.flash=0
  p.tx=a[4];p.ty=a[5];p.th=a[6];p.tt=a[7];p.hp=a[8];p.alive=!!(a[9]&1);p.dashT=a[9]&2?.1:0;p.safe=a[9]&4?.1:0;p.dashCd=a[10];p.tp=a[11];p.tw=a[12];p.revive=a[13];p.last=m[1]
  if(was&&!p.alive)p.downT=0
  if(Math.floor(ph*2)!==Math.floor(a[11]*2)&&a[12]>.3)ev.push({type:'step',id:p.id,x:a[4],y:a[5],scale:KINDS[p.kind].scale})
  if(Math.hypot(p.tx-p.x,p.ty-p.y)>8){p.x=p.tx;p.y=p.ty}}}
 else if(tag==='b'){if(s.shotTick!==m[1])s.shots=[];s.shotTick=m[1];for(const a of m.slice(2))s.shots.push({id:a[0],x:a[1],y:a[2],dx:a[3],dy:a[4],team:a[5],big:!!a[6],age:1})}
 else if(tag==='m'){if(s.mortarTick!==m[1])s.mortars=[];s.mortarTick=m[1];for(const a of m.slice(2))s.mortars.push({id:a[0],x:a[1],y:a[2],r:a[3],t:a[4],team:a[5]})}
 else if(tag==='e'){for(const e of m.slice(2)){ev.push(e);if(e.type==='fire'){const p=s.pilots.find(q=>q.id===e.id);if(p)p.kick=0}
  if(e.type==='round')s.pilots=s.pilots.filter(p=>p.last>=m[1])}}
 else if(tag==='r'){s.result=m[1];for(const a of m[2]){const p=s.pilots.find(q=>q.kind==='pilot'&&q.slot===a[0]);if(p){p.st={dmg:a[1],hits:a[2],shots:a[3],kills:a[4],revives:a[5]};p.hp=a[6]}}ev.push({type:'match',result:s.result})}
 return ev
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function smooth(s,dt){
 const a=1-Math.exp(-dt*16)
 for(const p of s.pilots){if(p.tx==null)continue
  p.x+=(p.tx-p.x)*a;p.y+=(p.ty-p.y)*a;p.heading+=wrap(p.th-p.heading)*a;p.turret+=wrap(p.tt-p.turret)*a;p.phase+=(p.tp-p.phase)*a;p.walk+=(p.tw-p.walk)*a
  p.kick+=dt;p.flash+=dt;if(!p.alive)p.downT+=dt}
 if(s.paused)return
 for(const b of s.shots){b.x+=b.dx*C.SHELL*dt;b.y+=b.dy*C.SHELL*dt}
 for(const m of s.mortars)m.t=Math.max(0,m.t-dt)
 if(s.phase==='play')s.timer=Math.max(0,s.timer-dt);else s.phaseT=Math.max(0,s.phaseT-dt)
}
