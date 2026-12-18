import {createMatch,step,C,MODES,NAMES,KINDS,aimPoint} from './sim.mjs'
import {createView,PILOT_HEX} from './view.mjs'
import {createInput,keyLabel} from './input.mjs'
import {createHud} from './hud.mjs'
import {createSound} from './sound.mjs'
import {createNet,netAvailable,newCode,pack,packResult,guestState,apply,smooth} from './net.mjs'
const $=id=>document.getElementById(id),capture=location.search.includes('capture')
const coarse=matchMedia('(pointer:coarse)').matches
const input=createInput(),hud=createHud(),sound=createSound()
let view,scene='loading',mode='coop',seats=[coarse?'touch':'keys','cpu','cpu','cpu'],s=null,paused=false,acc=0,last=0,clock=0,pauseHeld=false,seed=(Date.now()&0xffff)||1
const glb=Uint8Array.from(atob(window.GLB),c=>c.charCodeAt(0)).buffer
createView(glb,v=>{view=v;view.resize();go('menu');const h=location.hash.slice(1).toUpperCase();if(netAvailable&&/^GK[A-Z0-9]{4}$/.test(h)){role='guest';net.connect(h);drawMenu()};addEventListener('resize',()=>view.resize());if(!capture)requestAnimationFrame(loop);window.ready=1})

// --- play across devices. Host owns the match; guests send inputs and draw snapshots.
const me=Math.random().toString(36).slice(2,8),friends=new Map(),remoteIn=new Map()
let role=null,hostId=null,mySeat=-1,netClock=0,pending=[],shoulder=true,aim=0,aimSet=false
try{shoulder=localStorage.getItem('gk-view')!=='wide'}catch{}
// stick to arena axes: behind the Mek when the shoulder camera is on, otherwise by screen orientation
function steer(r){const a=view.chaseYaw;if(a!=null){const c=Math.cos(a),n=Math.sin(a);return {x:r.y*c+r.x*n,y:r.y*n-r.x*c}}const p=view.portrait;return {x:p?r.y:r.x,y:p?-r.x:r.y}}
// in the shoulder view a lone keyboard pilot turns with the left and right arrows (or Q and E) instead of strafing on them
function solo(r,seat){if(seat!=='keys')return r;const k=c=>input.key(c)?1:0;return {x:k('KeyD')-k('KeyA'),y:Math.max(-1,Math.min(1,k('KeyW')-k('KeyS')+k('ArrowUp')-k('ArrowDown')))}}
function turn(dt){
 const cid=chaseId(),p=cid>=0&&s.pilots.find(q=>q.id===cid);if(!p){aimSet=false;$('cross').style.display='none';view.reticle=null;return}
 if(!aimSet||s.phase==='intro'&&!aimHeld){aim=p.tx!=null?p.th:p.heading;aimSet=true;aimHeld=true}
 if(s.phase!=='intro')aimHeld=false
 const k=c=>input.key(c)?1:0,seat=s.remote?'':seats[p.slot],padN=seat.startsWith('pad')?+seat.slice(3):0
 aim-=input.takeLook()+((k('ArrowRight')+k('KeyE')-k('ArrowLeft')-k('KeyQ'))*2.6+input.padLook(padN)*3)*dt
 aim=Math.atan2(Math.sin(aim),Math.cos(aim))
 const c=$('cross');if(!p.alive||view.chaseYaw==null){c.style.display='none';view.reticle=null;return}
 const a=aimPoint(s,p),[x,y,ok]=view.screen(a.x,a.y,a.hit==='pilot'?4.2*C.MEK:6.7*C.MEK*.5)
 view.reticle=a;c.style.display=ok?'block':'none';c.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;c.classList.toggle('lock',a.hit==='pilot');c.classList.toggle('block',a.hit==='crate')
}
let aimHeld=false
// the pilot this device follows: the only local human, or the guest's own seat
function chaseId(){if(!s||!shoulder)return -1;let slot=-1;if(s.remote)slot=mySeat;else{const n=MODES[mode].seats,mine=seats.slice(0,n).map((x,i)=>x!=='cpu'&&!x.startsWith('net')?i:-1).filter(i=>i>=0);if(mine.length===1)slot=mine[0]}
 const p=s.pilots.find(q=>q.kind==='pilot'&&q.slot===slot);return p?p.id:-1}
const net=createNet({
 onOpen(){if(role==='guest')net.send({t:'h',k:me});lobby();drawMenu()},
 onClose(){const was=role;role=null;friends.clear();seats=seats.map(x=>x.startsWith('net')?'cpu':x);if(was==='guest'){s=null;go('menu');note('Connection to the host was lost.')}else if(was)note('Room closed.');drawMenu()},
 onJoin(){if(role==='host')lobby()},
 onLeave(id){if(role==='host'){const i=seats.indexOf('net:'+id);if(i>=0){seats[i]='cpu';const p=s&&s.pilots.find(q=>q.kind==='pilot'&&q.slot===i);if(p)p.ctrl='bot'}friends.delete(id);remoteIn.delete(id);lobby();drawMenu()}
  else if(id===hostId){net.close()}},
 onMessage(from,d){
  if(role==='host'){
   if(d&&d.t==='h'){if(!friends.has(from)){friends.set(from,d.k);const n=MODES[mode].seats;let i=seats.slice(0,n).indexOf('cpu');if(i>=0){seats[i]='net:'+from;const p=s&&scene==='match'&&s.pilots.find(q=>q.kind==='pilot'&&q.slot===i);if(p)p.ctrl='human'}}
    lobby();if(scene==='match')net.send({t:'s',m:mode});drawMenu()}
   else if(Array.isArray(d)&&d[0]==='i')remoteIn.set(from,{x:+d[1]||0,y:+d[2]||0,fire:!!d[3],dash:!!d[4],aim:typeof d[5]==='number'?d[5]:undefined})
  }else if(role==='guest'){
   if(d&&d.t==='l'){hostId=from;mode=d.m;mySeat=d.n[me]??-1;drawMenu()}
   if(from!==hostId)return
   if(d&&d.t==='s'){mode=d.m;aimSet=false;s=guestState(mode);view.reset();document.body.dataset.touch=coarse?'1':'0';$('seatno').textContent=mySeat+1;hud.build(s);go('match')}
   else if(d&&d.t==='q'){s=null;go('menu')}
   else if(Array.isArray(d)&&s&&s.remote){const ev=apply(s,d);if(ev.length){s.events=ev;consume();s.events=[]}}
  }
 }})
function lobby(){if(role!=='host'||!net.open)return;const n={};for(const [id,k] of friends){const i=seats.indexOf('net:'+id);if(i>=0)n[k]=i};net.send({t:'l',m:mode,n})}
function note(t){$('roomnote').textContent=t}
function host(){sound.unlock();if(role)return;role='host';net.connect(newCode());history.replaceState(null,'','#'+net.code);drawMenu()}
function leaveRoom(){if(role==='host')net.send({t:'q'});role=null;net.close();history.replaceState(null,'',location.pathname+location.search)}
function go(next){scene=next;document.body.dataset.scene=next;setPaused(false)
 if(next==='menu')drawMenu()}
function setPaused(v){paused=v;document.body.dataset.paused=v?'1':'0'}
function seatText(v,i){return v.startsWith('net')?'Friend · online':v==='cpu'?'Computer':v==='touch'?'Touch':v.startsWith('pad')?'Gamepad '+(+v.slice(3)+1):'Keys · '+keyLabel(seats.filter(x=>x==='keys').length===1?0:i).replace(/ · /g,' ')}
function drawMenu(){
 document.querySelectorAll('#modes button').forEach(b=>{b.classList.toggle('sel',b.dataset.mode===mode);b.disabled=role==='guest'})
 document.body.dataset.role=role||''
 const link=location.origin+location.pathname+'#'+net.code
 $('invite').style.display=netAvailable&&!role?'':'none';$('room').style.display=role?'':'none'
 if(role==='host'){$('roomlink').textContent=net.open?link.replace(/^https?:\/\//,''):'Opening room…';note(friends.size?friends.size+(friends.size>1?' friends':' friend')+' connected. Deploy when ready.':'Send this link. Your friend takes the next computer seat.')}
 if(role==='guest'){$('roomlink').textContent='Room '+net.code;note(!net.open?'Joining…':mySeat<0?'Connected. Waiting for a seat.':'You are P'+(mySeat+1)+' '+NAMES[mySeat]+'. Waiting for the host to deploy.')}
 $('deploy').style.display=role==='guest'?'none':''
 const n=MODES[mode].seats,box=$('pilots');box.innerHTML=''
 for(let i=0;i<n;i++){
  const b=document.createElement('button');b.className=seats[i]==='cpu'?'cpu':'';b.style.setProperty('--c',PILOT_HEX[i])
  const mine=role==='guest'&&i===mySeat
  b.innerHTML=`<b><i>P${i+1}</i>${NAMES[i]}</b><span>${role==='guest'?(mine?'You':i===0?'Host':'—'):seatText(seats[i],i)}</span>`
  if(role==='guest')b.className=mine?'':'cpu'
  b.onclick=()=>{sound.unlock();if(role==='guest'||seats[i].startsWith('net'))return;sound.play('ui');cycle(i);lobby();drawMenu()};box.append(b)
 }
 const humans=seats.slice(0,n).filter(x=>x!=='cpu').length
 $('hint').textContent=coarse&&seats[0]==='touch'?'Left thumb moves. Drag the right side to aim, also while holding Fire. Shells only reach 16 metres. Lightning dashes.'
  :humans>1?'Each pilot has their own keys. Tap a pilot to switch between keys, a gamepad and the computer.'
  :'WASD moves. Aim with the mouse (click the game first) or the left and right arrows. Space or click fires, Shift dashes, V switches view. Shells only reach 16 metres.'
}
function cycle(i){
 if(seats[i].startsWith('net'))return
 const taken=new Set(seats.filter((x,j)=>j!==i)),opts=[]
 if(coarse&&!taken.has('touch'))opts.push('touch')
 opts.push('keys');for(const g of input.pads())if(!taken.has('pad'+g.index))opts.push('pad'+g.index)
 opts.push('cpu');seats[i]=opts[(opts.indexOf(seats[i])+1)%opts.length]
}
function deploy(){
 sound.unlock();sound.play('ui')
 if(role==='guest')return
 const n=MODES[mode].seats
 if(role==='host'){for(const [id] of friends)if(!seats.slice(0,n).includes('net:'+id)){const j=seats.slice(0,n).indexOf('cpu');const old=seats.indexOf('net:'+id);if(old>=0)seats[old]='cpu';if(j>=0)seats[j]='net:'+id}lobby();net.send({t:'s',m:mode})}
 const use=seats.slice(0,n)
 s=createMatch({mode,seats:use.map(x=>x==='cpu'?'bot':'human'),seed:seed++})
 document.body.dataset.touch=use.includes('touch')?'1':'0';$('seatno').textContent=use.indexOf('touch')+1
 aimSet=false;view.reset();acc=0;netClock=0;pending=[...s.events];hud.build(s);consume();go('match')
}
function consume(){
 view.events(s.events,clock);hud.events(s,s.events)
 let marked=false
 for(const e of s.events){
  if(e.type==='fire')sound.play('fire',e.scale)
  else if(e.type==='hit'){sound.play(e.kill?'boom':'hit',e.scale)}
  else if(e.type==='crate')sound.play('crate');else if(e.type==='break')sound.play('boom',.5)
  else if(e.type==='wall'||e.type==='fizz')sound.play('wall');else if(e.type==='round')aimSet=false;else if(e.type==='step')sound.play('step',e.scale)
  else if(e.type==='dash')sound.play('dash');else if(e.type==='pack')sound.play('pack');else if(e.type==='revive')sound.play('revive')
  else if(e.type==='mark'){if(!marked){sound.play('mark');marked=true}}
  else if(e.type==='mortar')sound.play('boom',.8);else if(e.type==='go')sound.play('go')
  else if(e.type==='match'){sound.play(s.mode==='coop'?(e.result.win===0?'win':'lose'):'win');hud.result(s);if(role==='host')net.send(packResult(s));go('result')}
 }
}
function tick(){
 const n=MODES[mode].seats,raw=input.read(seats.slice(0,n)),p=view.portrait
 const cid=chaseId(),cp=cid>=0&&s.pilots.find(q=>q.id===cid),manual=cp&&view.chaseYaw!=null
 const inputs=raw.map((r,i)=>seats[i].startsWith('net')?remoteIn.get(seats[i].slice(4)):r&&(manual&&cp.slot===i?{...steer(solo(r,seats[i])),fire:r.fire||input.look.mouse,dash:r.dash,aim}:{...steer(r),fire:r.fire,dash:r.dash}))
 step(s,inputs);clock+=C.DT
 if(role==='host'){pending.push(...s.events.map(e=>({...e})));if(s.tick%3===0){for(const m of pack(s,pending,false))net.send(m);pending=[]}}
 consume()
}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000||0);last=now
 if(scene==='menu'){view.title(now/1000)
  for(let i=1;i<MODES[mode].seats;i++)if(seats[i]==='cpu'&&input.firePressed(i)){seats[i]='keys';if(seats[0]==='touch')seats[0]='touch';drawMenu()}
  const g=input.anyPadButton();if(g>=0&&!seats.includes('pad'+g)){const i=seats.slice(0,MODES[mode].seats).findIndex((x,j)=>x==='cpu'||(j===0&&x==='keys'&&false));if(i>=0){seats[i]='pad'+g;drawMenu()}}
 }else if(s){
  const ph=input.pausePressed();if(ph&&!pauseHeld&&scene==='match'&&!s.remote)setPaused(!paused);pauseHeld=ph
  if(s.remote){
   // guest: draw the host's match and send this device's controls about 30 times a second
   smooth(s,dt);clock+=dt;netClock+=dt
   if(netClock>.033&&scene==='match'){netClock=0;const p=view.portrait,a=input.read(['keys'])[0],t=input.touch,g=input.read(['pad0'])[0],x=Math.max(-1,Math.min(1,a.x+t.x+g.x)),y=Math.max(-1,Math.min(1,a.y+t.y+g.y))
    const sh=view.chaseYaw!=null,mv=sh?{x:Math.max(-1,Math.min(1,solo(a,'keys').x+t.x+g.x)),y:Math.max(-1,Math.min(1,solo(a,'keys').y+t.y+g.y))}:{x,y},v=steer(mv)
    const m=['i',Math.round(v.x*100)/100,Math.round(v.y*100)/100,a.fire||t.fire||g.fire||input.look.mouse?1:0,a.dash||t.dash||g.dash?1:0];if(sh)m.push(Math.round(aim*1000)/1000);net.send(m)}
   document.body.dataset.paused=s.paused&&scene==='match'?'1':'0'
  }else if(scene==='match'&&!paused){acc+=dt;let n=0;while(acc>=C.DT&&n++<6&&scene==='match'){tick();acc-=C.DT}if(n>=6)acc=0}
  else if(scene==='match'&&paused&&role==='host'&&(netClock+=dt)>.5){netClock=0;for(const m of pack(s,[],true))net.send(m)}
  turn(paused?0:dt);view.frame(s,clock,paused?0:dt,chaseId(),aimSet?aim:null);hud.update(s,view,sound);turn(0)
  const mine=s.pilots.find(q=>q.slot===(s.remote?mySeat:seats.indexOf('touch'))&&q.kind==='pilot');if(mine)$('tdash').classList.toggle('wait',mine.dashCd>0)
 }
 requestAnimationFrame(loop)
}
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{if(role==='guest')return;sound.unlock();sound.play('ui');mode=b.dataset.mode;seats=seats.map((x,i)=>x.startsWith('net')&&i>=MODES[mode].seats?'cpu':x);drawMenu();lobby()})
$('deploy').onclick=deploy;$('again').onclick=deploy
$('tomenu').onclick=$('quit').onclick=()=>{sound.play('ui');if(role==='host')net.send({t:'q'});if(role==='guest')leaveRoom();s=null;go('menu')}
$('invite').onclick=host;$('leave').onclick=()=>{leaveRoom();drawMenu()}
$('copy').onclick=async()=>{const link=location.origin+location.pathname+'#'+net.code;try{if(navigator.share&&coarse)await navigator.share({title:'Gilgamek · Uruk Arena',url:link});else{await navigator.clipboard.writeText(link);note('Link copied.')}}catch{note(link)}}
document.addEventListener('mousedown',e=>{if(scene==='match'&&!paused&&!coarse&&view.chaseYaw!=null&&!document.pointerLockElement&&e.target.closest&&!e.target.closest('button'))view.renderer.domElement.requestPointerLock?.()})
$('viewbtn').onclick=()=>{shoulder=!shoulder;try{localStorage.setItem('gk-view',shoulder?'shoulder':'wide')}catch{};sound.play('ui')}
addEventListener('keydown',e=>{if(e.code==='KeyV'&&scene==='match'&&!e.repeat)$('viewbtn').click()})
$('pause').onclick=()=>{if(!s||!s.remote)setPaused(true)};$('resume').onclick=()=>setPaused(false)
$('mute').onclick=()=>{sound.unlock();$('mute').textContent=sound.toggle()?'Sound off':'Sound on'}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='match'&&!role)setPaused(true)})
addEventListener('keydown',e=>{if(scene==='menu'&&e.code==='Enter'&&!e.repeat&&document.activeElement===document.body)deploy()})
addEventListener('contextmenu',e=>e.preventDefault())
// test hooks: ?capture stops the frame loop so a script can step and draw exact frames
window.gm={get role(){return role},get seats(){return seats},host,start(m,st){mode=m;if(st)seats=st;deploy()},run(n,inputs){for(let i=0;i<n&&scene==='match';i++){if(inputs){step(s,inputs);clock+=C.DT;consume()}else tick()}},
 draw(t){if(scene==='menu')view.title(t||0);else{turn(0);view.frame(s,clock,1/60,chaseId(),aimSet?aim:null);turn(0);view.frame(s,clock,1,chaseId(),aimSet?aim:null);hud.update(s,view,sound);turn(0)}},set aim(v){aim=v;aimSet=true},get aim(){return aim},get s(){return s},get scene(){return scene},menu(){s=null;go('menu')}}
