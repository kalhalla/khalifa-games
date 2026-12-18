import {createMatch,step,C,MODES,NAMES,KINDS} from './sim.mjs'
import {createView,PILOT_HEX} from './view.mjs'
import {createInput,keyLabel} from './input.mjs'
import {createHud} from './hud.mjs'
import {createSound} from './sound.mjs'
const $=id=>document.getElementById(id),capture=location.search.includes('capture')
const coarse=matchMedia('(pointer:coarse)').matches
const input=createInput(),hud=createHud(),sound=createSound()
let view,scene='loading',mode='coop',seats=[coarse?'touch':'keys','cpu','cpu','cpu'],s=null,paused=false,acc=0,last=0,clock=0,pauseHeld=false,seed=(Date.now()&0xffff)||1
const glb=Uint8Array.from(atob(window.GLB),c=>c.charCodeAt(0)).buffer
createView(glb,v=>{view=v;view.resize();go('menu');addEventListener('resize',()=>view.resize());if(!capture)requestAnimationFrame(loop);window.ready=1})

function go(next){scene=next;document.body.dataset.scene=next;setPaused(false)
 if(next==='menu')drawMenu()}
function setPaused(v){paused=v;document.body.dataset.paused=v?'1':'0'}
function seatText(v,i){return v==='cpu'?'Computer':v==='touch'?'Touch':v.startsWith('pad')?'Gamepad '+(+v.slice(3)+1):'Keys · '+keyLabel(seats.filter(x=>x==='keys').length===1?0:i).replace(/ · /g,' ')}
function drawMenu(){
 document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('sel',b.dataset.mode===mode))
 const n=MODES[mode].seats,box=$('pilots');box.innerHTML=''
 for(let i=0;i<n;i++){
  const b=document.createElement('button');b.className=seats[i]==='cpu'?'cpu':'';b.style.setProperty('--c',PILOT_HEX[i])
  b.innerHTML=`<b><i>P${i+1}</i>${NAMES[i]}</b><span>${seatText(seats[i],i)}</span>`
  b.onclick=()=>{sound.unlock();sound.play('ui');cycle(i);drawMenu()};box.append(b)
 }
 const humans=seats.slice(0,n).filter(x=>x!=='cpu').length
 $('hint').textContent=coarse&&seats[0]==='touch'?'Left thumb moves. Hold Fire. The lightning button dashes. The turret aims itself. Tap a pilot to change who flies it.'
  :humans>1?'Each pilot has their own keys. Tap a pilot to switch between keys, a gamepad and the computer.'
  :'Move with WASD or arrows. Hold Space to fire. Shift dashes. The turret aims itself. Tap a pilot to add a second player.'
}
function cycle(i){
 const taken=new Set(seats.filter((x,j)=>j!==i)),opts=[]
 if(coarse&&!taken.has('touch'))opts.push('touch')
 opts.push('keys');for(const g of input.pads())if(!taken.has('pad'+g.index))opts.push('pad'+g.index)
 opts.push('cpu');seats[i]=opts[(opts.indexOf(seats[i])+1)%opts.length]
}
function deploy(){
 sound.unlock();sound.play('ui')
 const n=MODES[mode].seats,use=seats.slice(0,n)
 s=createMatch({mode,seats:use.map(x=>x==='cpu'?'bot':'human'),seed:seed++})
 document.body.dataset.touch=use.includes('touch')?'1':'0';$('seatno').textContent=use.indexOf('touch')+1
 view.reset();acc=0;hud.build(s);consume();go('match')
}
function consume(){
 view.events(s.events,clock);hud.events(s,s.events)
 let marked=false
 for(const e of s.events){
  if(e.type==='fire')sound.play('fire',e.scale)
  else if(e.type==='hit'){sound.play(e.kill?'boom':'hit',e.scale)}
  else if(e.type==='crate')sound.play('crate');else if(e.type==='break')sound.play('boom',.5)
  else if(e.type==='wall')sound.play('wall');else if(e.type==='step')sound.play('step',e.scale)
  else if(e.type==='dash')sound.play('dash');else if(e.type==='pack')sound.play('pack');else if(e.type==='revive')sound.play('revive')
  else if(e.type==='mark'){if(!marked){sound.play('mark');marked=true}}
  else if(e.type==='mortar')sound.play('boom',.8);else if(e.type==='go')sound.play('go')
  else if(e.type==='match'){sound.play(s.mode==='coop'?(e.result.win===0?'win':'lose'):'win');hud.result(s);go('result')}
 }
}
function tick(){
 const n=MODES[mode].seats,raw=input.read(seats.slice(0,n)),p=view.portrait
 const inputs=raw.map(r=>r&&{x:p?r.y:r.x,y:p?-r.x:r.y,fire:r.fire,dash:r.dash})
 step(s,inputs);clock+=C.DT;consume()
}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000||0);last=now
 if(scene==='menu'){view.title(now/1000)
  for(let i=1;i<MODES[mode].seats;i++)if(seats[i]==='cpu'&&input.firePressed(i)){seats[i]='keys';if(seats[0]==='touch')seats[0]='touch';drawMenu()}
  const g=input.anyPadButton();if(g>=0&&!seats.includes('pad'+g)){const i=seats.slice(0,MODES[mode].seats).findIndex((x,j)=>x==='cpu'||(j===0&&x==='keys'&&false));if(i>=0){seats[i]='pad'+g;drawMenu()}}
 }else if(s){
  const ph=input.pausePressed();if(ph&&!pauseHeld&&scene==='match')setPaused(!paused);pauseHeld=ph
  if(scene==='match'&&!paused){acc+=dt;let n=0;while(acc>=C.DT&&n++<6&&scene==='match'){tick();acc-=C.DT}if(n>=6)acc=0}
  view.frame(s,clock,paused?0:dt);hud.update(s,view,sound)
  const me=s.pilots.find(q=>q.slot===seats.indexOf('touch')&&q.kind==='pilot');if(me)$('tdash').classList.toggle('wait',me.dashCd>0)
 }
 requestAnimationFrame(loop)
}
document.querySelectorAll('#modes button').forEach(b=>b.onclick=()=>{sound.unlock();sound.play('ui');mode=b.dataset.mode;drawMenu()})
$('deploy').onclick=deploy;$('again').onclick=deploy
$('tomenu').onclick=$('quit').onclick=()=>{sound.play('ui');s=null;go('menu')}
$('pause').onclick=()=>setPaused(true);$('resume').onclick=()=>setPaused(false)
$('mute').onclick=()=>{sound.unlock();$('mute').textContent=sound.toggle()?'Sound off':'Sound on'}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='match')setPaused(true)})
addEventListener('keydown',e=>{if(scene==='menu'&&e.code==='Enter'&&!e.repeat&&document.activeElement===document.body)deploy()})
addEventListener('contextmenu',e=>e.preventDefault())
// test hooks: ?capture stops the frame loop so a script can step and draw exact frames
window.gm={start(m,st){mode=m;if(st)seats=st;deploy()},run(n,inputs){for(let i=0;i<n&&scene==='match';i++){if(inputs){step(s,inputs);clock+=C.DT;consume()}else tick()}},
 draw(t){if(scene==='menu')view.title(t||0);else{view.frame(s,clock,1/60);view.frame(s,clock,1);hud.update(s,view,sound)}},get s(){return s},get scene(){return scene},menu(){s=null;go('menu')}}
