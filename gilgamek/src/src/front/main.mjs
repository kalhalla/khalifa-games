import {createBattle,step,order,F,TYPES,MESAS} from './sim.mjs'
import {createView} from './view.mjs'
import {createSound} from '../sound.mjs'
const $=id=>document.getElementById(id),capture=location.search.includes('capture')
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
const sound=createSound(),sel=new Set()
let view,s,scene='loading',paused=false,acc=0,last=0,clock=0,speed=1,seed=(Date.now()&0xffff)||7,frameN=0,toastT=0,fireBudget=0
const glb=Uint8Array.from(atob(window.GLB),c=>c.charCodeAt(0)).buffer
createView(glb,window.LOD,v=>{view=v;view.resize();addEventListener('resize',()=>{view.resize();view.clamp()});fresh();go('intro');bind();if(!capture)requestAnimationFrame(loop);window.ready=1})
function go(n){scene=n;document.body.dataset.scene=n;setPaused(false)}
function setPaused(v){paused=v;document.body.dataset.paused=v?'1':'0'}
function fresh(auto=false){
 s=createBattle({seed:seed++,auto});sel.clear();clock=0;acc=0
 view.look.x=-128;view.look.y=0;view.look.d=view.portrait?250:150;view.clamp()
 $('tags').innerHTML='';tags.clear();chips();$('oauto').classList.toggle('on',auto);tip()
}
const LETTER={hero:'G',scout:'L',line:'F',heavy:'S',bull:'B'},tags=new Map()
function chips(){
 const box=$('chips');box.innerHTML=''
 const all=el('button','chip','<b>All</b><small>select</small>');all.onclick=()=>{sound.unlock();const mine=s.cohorts.filter(c=>c.team===0&&c.alive);const every=mine.every(c=>sel.has(c.id));sel.clear();if(!every)mine.forEach(c=>sel.add(c.id));tip()};box.append(all)
 for(const c of s.cohorts.filter(c=>c.team===0)){
  const b=el('button','chip',`<b>${c.idx||'G'}</b><small>${c.idx?c.name.split(' ')[1]:'Gilgamek'}</small><div class="bar"><i></i></div>`);b.dataset.c=c.id
  let lastTap=0;b.onclick=()=>{sound.unlock();pick(c.id);const now=performance.now();if(now-lastTap<350){view.look.x=c.mx;view.look.y=c.my}lastTap=now};box.append(b)
 }
}
function pick(id,add=false){if(sel.has(id)&&sel.size===1)sel.clear();else{if(!add)sel.clear();sel.add(id)}sound.play('ui');tip()}
function tip(){$('tip').textContent=s.auto?'Auto-command is giving the orders. Tap Auto to take over.':sel.size?'Tap the ground to send them. Tap an Ember banner to attack it.':'Tap a cohort banner or a card below. Double-tap a card to jump to it. Drag to pan, pinch or scroll to zoom.'}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('on');toastT=performance.now()+2200}
function give(kind,x,y,chase=-1){
 if(!sel.size||s.auto)return
 const ids=[...sel].filter(id=>s.cohorts[id].alive);if(!ids.length)return
 // spread several cohorts across the line of march instead of stacking them on one spot
 let mx=0,my=0;for(const id of ids){mx+=s.cohorts[id].mx;my+=s.cohorts[id].my};mx/=ids.length;my/=ids.length
 const a=x!=null?Math.atan2(y-my,x-mx):0,px=-Math.sin(a),py=Math.cos(a)
 ids.sort((p,q)=>(s.cohorts[p].mx*px+s.cohorts[p].my*py)-(s.cohorts[q].mx*px+s.cohorts[q].my*py))
 ids.forEach((id,i)=>{const off=(i-(ids.length-1)/2)*(s.cohorts[id].n0>1?26:14)
  if(kind==='advance')order(s,id,'advance',x+px*off,y+py*off,chase);else if(kind==='hold')order(s,id,'hold');else order(s,id,'retreat')
  s.cohorts[id].broken=false})
 sound.play(kind==='retreat'?'dash':'go')
}
function hud(){
 const tb=$('tags')
 for(const c of s.cohorts){
  let t=tags.get(c.id)
  if(!t){const e=el('div','tag'+(c.team?' e':''),`<b>${c.team?LETTER[c.kind]:(c.idx||'G')}</b><div class="bar"><i></i></div>`);e.style.setProperty('--c',c.team?'#e8452c':'#7fe0cf')
   e.addEventListener('pointerdown',ev=>{ev.stopPropagation();sound.unlock();if(c.team){if(sel.size){give('advance',c.mx,c.my,c.id);toast('Attack '+c.name)}}else pick(c.id,ev.shiftKey)});tb.append(e);t={e,i:e.querySelector('i')};tags.set(c.id,t)}
  if(!c.alive){t.e.style.display='none';continue}
  const h=c.kind==='hero'||c.kind==='bull'?24:13,[x,y,ok]=view.screen(c.mx??c.x,c.my??c.y,h)
  t.e.style.display=ok?'':'none';if(!ok)continue
  t.e.style.transform=`translate(${x.toFixed(1)}px,${(y-30).toFixed(1)}px)`;t.i.style.transform=`scaleX(${Math.min(1,c.alive/c.n0*c.hp)})`
  t.e.classList.toggle('sel',sel.has(c.id));t.e.classList.toggle('broken',c.broken)
 }
 s.bases.forEach((b,i)=>{let t=tags.get('b'+i);if(!t){const e=el('div','tag base',`<b>${b.name}</b><div class="bar"><i></i></div>`);e.style.setProperty('--c',i?'#ff5a4a':'#7fe0cf');tb.append(e);t={e,i:e.querySelector('i')};tags.set('b'+i,t)}
  const [x,y,ok]=view.screen(b.x,b.y,30);t.e.style.display=ok?'':'none';t.e.style.transform=`translate(${x.toFixed(1)}px,${(y-22).toFixed(1)}px)`;t.i.style.transform=`scaleX(${b.hp/b.maxHp})`})
 if(frameN%6)return
 for(const b of $('chips').children){const id=b.dataset.c;if(id==null)continue;const c=s.cohorts[id];b.classList.toggle('sel',sel.has(c.id));b.classList.toggle('dead',!c.alive);b.classList.toggle('broken',c.broken&&c.alive);b.querySelector('i').style.transform=`scaleX(${c.alive?Math.min(1,c.alive/c.n0*c.hp):0})`}
 $('nd').textContent=s.count[0];$('ne').textContent=s.count[1];$('fbar').firstChild.style.transform=`scaleX(${s.count[0]/Math.max(1,s.count[0]+s.count[1])})`
 const sec=Math.floor(s.time);$('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
 if(performance.now()>toastT)$('toast').classList.remove('on')
}
function minimap(){
 const cv=$('map'),p=view.portrait;if(p!==(cv.width<cv.height)){cv.width=p?104:168;cv.height=p?168:104}
 const g=cv.getContext('2d'),W=cv.width,H=cv.height,mp=(x,y)=>p?[(.5-y/(F.H+20))*W,(.5-x/(F.W+20))*H]:[(.5+x/(F.W+20))*W,(.5-y/(F.H+20))*H]
 g.clearRect(0,0,W,H);g.fillStyle='#8a4a3a';for(const [x,y,r] of MESAS){const [a,b]=mp(x,y);g.beginPath();g.arc(a,b,r*W/(p?F.H:F.W),0,7);g.fill()}
 for(const b of s.bases){const [a,c]=mp(b.x,b.y);g.fillStyle=b.team?'#ff5a4a':'#7fe0cf';g.fillRect(a-4,c-4,8,8)}
 for(const u of s.units){if(!u.alive)continue;const [a,b]=mp(u.x,u.y);g.fillStyle=u.team?'#ff6a55':(sel.has(u.c)?'#fff0d2':'#7fe0cf');const z=TYPES[u.type].rank?1.6:2.4;g.fillRect(a-z/2,b-z/2,z,z)}
 const [a,b]=mp(view.look.x,view.look.y),r=view.look.d*.32*W/(p?F.H:F.W);g.strokeStyle='#fff0d2';g.lineWidth=1;g.strokeRect(a-r*(p?.6:1),b-r*(p?1:.6),r*2*(p?.6:1),r*2*(p?1:.6))
}
function consume(){
 view.events(s.events,clock,sel)
 for(const e of s.events){
  if(e.type==='fire'){if(fireBudget>0){const d=Math.hypot(e.x-view.look.x,e.y-view.look.y);if(d<view.look.d*.8){fireBudget--;sound.play('fire',.55+e.k*.35)}}}
  else if(e.type==='death'){const d=Math.hypot(e.x-view.look.x,e.y-view.look.y);if(d<view.look.d)sound.play('boom',.35+.2*e.k)}
  else if(e.type==='broken'){const c=s.cohorts[e.c];toast(c.name+(c.team?' breaks and runs':' is broken. Falling back'))}
  else if(e.type==='result'){$('rtitle').textContent=e.result.title;$('rwhy').textContent=e.result.why;$('rstats').textContent=`Dawn ${s.count[0]} of ${s.start[0]} standing · Ember ${s.count[1]} of ${s.start[1]} · ${Math.floor(s.time/60)}:${String(Math.floor(s.time%60)).padStart(2,'0')}`;sound.play(e.result.win?'lose':'win');go('result')}
 }
}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000||0);last=now;frameN++
 if(scene==='battle'&&!paused){acc+=dt*speed;let n=0;fireBudget=2;while(acc>=F.DT&&n++<8&&scene==='battle'){step(s);clock+=F.DT;consume();acc-=F.DT}if(n>=8)acc=0}
 if(scene==='intro'){view.look.y=Math.sin(now/5000)*26}
 keysPan(dt)
 view.frame(s,clock,paused?0:dt,scene==='battle'&&!paused?Math.min(1,acc/F.DT):1,sel);hud();if(frameN%6===0)minimap()
 requestAnimationFrame(loop)
}
const held=new Set()
function keysPan(dt){
 let x=(held.has('KeyD')||held.has('ArrowRight')?1:0)-(held.has('KeyA')||held.has('ArrowLeft')?1:0),y=(held.has('KeyW')||held.has('ArrowUp')?1:0)-(held.has('KeyS')||held.has('ArrowDown')?1:0)
 if(x||y){pan(-x*dt*900,y*dt*900)}
}
function pan(dx,dy){const [mx,my]=view.scale(),p=view.portrait,sx=-dx*mx,sy=dy*my;view.look.x+=p?sy:sx;view.look.y+=p?-sx:sy;view.clamp()}
function bind(){
 const cv=view&&document.querySelector('body>canvas'),pts=new Map();let moved=0,downT=0,spread=0
 cv.addEventListener('pointerdown',e=>{sound.unlock();cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){moved=0;downT=performance.now()}
  if(pts.size===2){const [a,b]=[...pts.values()];spread=Math.hypot(a[0]-b[0],a[1]-b[1])}})
 cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return
  const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY])
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));if(spread){view.look.d*=spread/d;view.clamp()}spread=d;moved=99;pan(dx/2,dy/2)}
  else{moved+=Math.abs(dx)+Math.abs(dy);if(moved>10)pan(dx,dy)}})
 const up=e=>{if(!pts.has(e.pointerId))return;const one=pts.size===1;pts.delete(e.pointerId);spread=0
  if(one&&moved<=10&&performance.now()-downT<450&&scene==='battle'){const q=view.pick(e.clientX,e.clientY);if(q&&Math.abs(q[0])<F.W/2+4&&Math.abs(q[1])<F.H/2+4){if(sel.size&&!s.auto)give('advance',q[0],q[1]);else if(!s.auto)tip()}}}
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);spread=0})
 cv.addEventListener('wheel',e=>{e.preventDefault();view.look.d*=Math.exp(e.deltaY*.0012);view.clamp()},{passive:false})
 const map=$('map'),jump=e=>{const r=map.getBoundingClientRect(),u=(e.clientX-r.left)/r.width-.5,v=(e.clientY-r.top)/r.height-.5
  if(view.portrait){view.look.x=-v*(F.W+20);view.look.y=-u*(F.H+20)}else{view.look.x=u*(F.W+20);view.look.y=-v*(F.H+20)}view.clamp()}
 map.addEventListener('pointerdown',e=>{map.setPointerCapture(e.pointerId);jump(e)});map.addEventListener('pointermove',e=>{if(map.hasPointerCapture(e.pointerId))jump(e)})
 addEventListener('keydown',e=>{held.add(e.code);if(scene!=='battle')return
  if(e.code==='Escape'||e.code==='KeyP')setPaused(!paused)
  const n=e.code.startsWith('Digit')?+e.code.slice(5):-1;if(n>=0&&n<=6){const c=s.cohorts.find(c=>c.team===0&&c.idx===n);if(c)pick(c.id,e.shiftKey)}
  if(e.code==='KeyH')give('hold');if(e.code==='KeyB')give('retreat');if(e.code==='KeyQ')$('chips').firstChild.click()})
 addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>held.clear())
 $('ohold').onclick=()=>give('hold');$('oback').onclick=()=>give('retreat')
 $('oauto').onclick=()=>{s.auto=!s.auto;$('oauto').classList.toggle('on',s.auto);sound.play('ui');tip()}
 $('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('speed').textContent='×'+speed}
 $('pause').onclick=()=>setPaused(true);$('resume').onclick=()=>setPaused(false)
 $('command').onclick=()=>{sound.unlock();sound.play('go');go('battle')};$('watch').onclick=()=>{sound.unlock();s.auto=true;$('oauto').classList.add('on');tip();go('battle')}
 $('restart').onclick=$('again').onclick=()=>{fresh();go('intro')}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='battle')setPaused(true)});addEventListener('contextmenu',e=>e.preventDefault())
}
window.gm={get s(){return s},get view(){return view},sel,run(n){for(let i=0;i<n&&!s.result;i++){step(s);clock+=F.DT;consume()}},draw(){view.frame(s,clock,1/60,1,sel);hud();minimap()},start(auto){s.auto=!!auto;go('battle')},give,order:(...a)=>order(s,...a)}
