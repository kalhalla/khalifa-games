// Mars duel, link test. One player sets a defence and sends a link; the other attacks it for three minutes
// and sends the result back. Nothing is stored on a server: the plan, the result and the orders ride in the link.
import {createBattle,step,fixPlan,F,STANCES,DEFAULT_PLAN,LAYOUTS,MESAS,BASES,RIFLES,VEH} from './sim.mjs'
import {hurt,hurtWork} from './sim.mjs'
import {createView} from './view.mjs'
import {createSound} from '../sound.mjs'
import {createGlobe} from './globe.mjs'
import {createHangar} from './hangar.mjs'
import {REGIONS,PLACES,regionPlan,regionPicks} from './regions.mjs'
import {FLEET,CLASSES,byId,fixPicks,DEF_V,ATT_V} from './fleet.mjs'
import {pack,unpack,cleanName,VERSION,logOrder,readOrders,applyOrder,whyCode} from './link.mjs'
const $=id=>document.getElementById(id),capture=location.search.includes('capture')
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
const ev=(n,d)=>{try{window.kgEvent&&window.kgEvent(n,d)}catch{}}
const store={get(k,d){try{const v=localStorage.getItem('duel-'+k);return v==null?d:JSON.parse(v)}catch{return d}},set(k,v){try{localStorage.setItem('duel-'+k,JSON.stringify(v))}catch{}}}
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),rand=()=>1+Math.floor(Math.random()*0xfffffe)
const sound=createSound(),sel=new Set(),tags=new Map()
const lay=()=>REGIONS[region].place,dlay=()=>REGIONS[duel.t].place
let shown=0,globe,region=0,taken=store.get('taken',[])
let view,s,scene='loading',mode='home',paused=false,acc=0,last=0,clock=0,speed=1,frameN=0,toastT=0,fireBudget=0
let hangar,picks=[fixPicks(store.get('av',ATT_V),ATT_V),fixPicks(store.get('dv',DEF_V),DEF_V)]
let duel=null,plan=fixPlan(store.get('plan3',DEFAULT_PLAN)),seed=rand(),log=null,replay=null,replayK=0,tries=0,outcome=null,me=cleanName(store.get('name','')),mismatch=false
const bytes=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0)).buffer
createView(window.FLEETP,bytes(window.FLEETB),window.POSES,v=>{view=v;view.resize();globe=createGlobe($('globe'),$('gtags'),REGIONS,pickRegion,window.MARS);hangar=createHangar(globe.renderer,view.fleet)
 addEventListener('resize',()=>{view.resize();view.clamp();globe.resize();drawMapBase()});bind();fresh({seed:7,plan:DEFAULT_PLAN},88);boot();if(!capture)requestAnimationFrame(loop);window.ready=1})

function go(n,m){scene=n;if(m)mode=m;document.body.dataset.scene=n;document.body.dataset.mode=mode;setPaused(false);view.zone=mode==='setup';tip()}
function setPaused(v){paused=v;document.body.dataset.paused=v?'1':'0'}
const mine=()=>mode==='setup'?1:0
const label=c=>c.kind==='marine'?String(c.idx+1):c.name
const GLYPH={Meks:'M',Armour:'T',Artillery:'A',Drones:'D',Aerostats:'B',Rovers:'R'},short=c=>c.kind==='marine'?String(c.idx+1):GLYPH[byId[c.kind].type]+'×'+byId[c.kind].n*VEH
const names=p=>p.map(i=>(FLEET[i].n*VEH>1?FLEET[i].n*VEH+' ':'')+FLEET[i].name).join(', ')
function fresh(o,lookX){
 s=createBattle(o);if(s.layout!==shown){shown=s.layout;view.setLayout()}else view.mend();view.clearVehicles();sel.clear();clock=0;acc=0;speed=1;$('speed').textContent='×1'
 $('tags').innerHTML='';tags.clear();barks.length=0;chips()
 // unpack this battle's vehicles one at a time while the words are on screen, so the first shots don't stutter
 {const want=[...new Set(s.units.map(u=>byId[u.type]?.i).filter(i=>i!=null))],own=s;const next=()=>{if(s!==own||!want.length)return;view.fleet.model?.(want.shift());setTimeout(next,30)};if(!capture)setTimeout(next,60)}
 if(lookX!=null){view.look.x=lookX;view.look.y=0;view.look.d=view.portrait?128:96;view.clamp()}
 drawMapBase()
}
// --- the small map: the whole field, squads as marks, what the camera sees as a frame. Tap or drag on it to go there.
const mapC=$('map'),mapX=mapC.getContext('2d'),mapB=document.createElement('canvas');let mapUp=true
const mapXY=(x,y)=>{const u=(x+F.W/2)/F.W,v=(y+F.H/2)/F.H;return mapUp?[v*mapC.width,(1-u)*mapC.height]:[u*mapC.width,v*mapC.height]}
function drawMapBase(){
 if(!view||!s)return;mapUp=view.portrait;const k=2;mapC.width=mapB.width=(mapUp?76:152)*k;mapC.height=mapB.height=(mapUp?135:85)*k;const c=mapB.getContext('2d'),m=mapB.width/(mapUp?F.H:F.W),L=LAYOUTS[s.layout],sg=L.flip?-1:1
 c.fillStyle='#c99a72';c.fillRect(0,0,mapB.width,mapB.height);c.lineWidth=5.5*m;c.strokeStyle='#8d6f64';for(const R of L.place.roads){c.beginPath();R.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](...mapXY(x,y*sg)));c.stroke()}
 for(const [x,y,r,kind] of MESAS){c.beginPath();c.arc(...mapXY(x,y),r*m,0,7);c.fillStyle=kind===0?'#8a4526':kind===4?'#4d5a86':'#efe0cc';c.fill()}
}
function drawMap(){
 const c=mapX,w=mapC.width;c.drawImage(mapB,0,0);const [bx,by]=mapXY(BASES[1].x,0);c.fillStyle='#ff5a4a';c.strokeStyle='#1d1420';c.lineWidth=3;c.beginPath();c.moveTo(bx,by-10);c.lineTo(bx+9,by);c.lineTo(bx,by+10);c.lineTo(bx-9,by);c.closePath();c.stroke();c.fill()
 for(const q of s.cohorts){if(!q.alive)continue;const [x,y]=mapXY(q.mx,q.my),R=q.kind==='marine'?6:7.5,on=sel.has(q.id);c.beginPath();if(q.kind==='marine')c.arc(x,y,R,0,7);else c.rect(x-R,y-R*.8,R*2,R*1.6);c.lineWidth=on?6:3;c.strokeStyle=on?'#fff0d2':'#1d1420';c.stroke();c.fillStyle=q.team?'#e8452c':'#3fd0b8';c.fill()}
 const k=view.corners();if(k.every(Boolean)){c.beginPath();k.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](...mapXY(x,y)));c.closePath();c.lineWidth=3;c.strokeStyle='#fff6e0';c.stroke()}
}
function mapGo(e){const b=mapC.getBoundingClientRect(),u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height;if(mapUp){view.look.x=(1-v)*F.W-F.W/2;view.look.y=u*F.H-F.H/2}else{view.look.x=u*F.W-F.W/2;view.look.y=v*F.H-F.H/2}view.clamp()}
function chips(){
 const box=$('chips');box.innerHTML=''
 for(const c of s.cohorts.filter(c=>c.team===mine())){
  const b=el('button','chip',`<b>${short(c)}</b><small>${c.kind==='marine'?'Rifles':c.name}</small><div class="bar"><i></i></div>`);b.dataset.c=c.id
  let lastTap=0;b.onclick=()=>{sound.unlock();pick(c.id);const now=performance.now();if(now-lastTap<350){view.look.x=c.mx;view.look.y=c.my;view.clamp()}lastTap=now};box.append(b)
 }
}
function pick(id){
 if(mode==='setup'){sel.clear();sel.add(id)}else if(sel.has(id)&&sel.size===1)sel.clear();else{sel.clear();sel.add(id)}
 sound.play('ui');tip();stanceButtons()
}
function stanceButtons(){const id=[...sel][0],c=id!=null?s.cohorts[id]:null;for(const b of $('stances').children)b.classList.toggle('on',!!c&&c.stance===+b.dataset.k)}
function tip(){
 const t=$('tip');if(!s)return
 t.textContent=mode==='setup'?(sel.size?'Tap the ground behind the dotted line to place this squad. Then give it a standing order.':'Tap a squad, then tap the ground to place it. Hold digs in, and shifts only to protect the beacon. Counter waits, then charges. Hunt goes straight out.')
  :mode==='attack'?(sel.size?'Tap the ground to send them. Tap a red banner to attack that squad. Hold digs in behind rocks.':'Tap a squad card or banner, then tap the ground. Destroy the beacon or every defender.')
  :mode==='test'?'The computer is attacking your defence.':mode==='replay'?'Replay of the battle.':''
}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('on');toastT=performance.now()+2400}
// --- orders (attacker, live). Every order is logged, and goes through the same path a replay uses.
function give(kind,x,y,chase=-1){
 if(mode!=='attack'||scene!=='battle'||paused||!sel.size||s.result)return
 const ids=[...sel].filter(id=>s.cohorts[id].alive&&s.cohorts[id].team===0);if(!ids.length)return
 // several squads sent to one spot line up abreast of it, in the order they already stand, instead of piling in
 if(ids.length>1)ids.sort((a,b)=>s.cohorts[a].my-s.cohorts[b].my)
 const gap=Math.min(24,(F.H-28)/ids.length),edge=F.H/2-10,mid=ids.length>1&&chase<0&&y!=null?Math.max(-edge+gap*(ids.length-1)/2,Math.min(edge-gap*(ids.length-1)/2,y)):y
 for(const [k,id] of ids.entries()){
  const yy=ids.length>1&&chase<0?mid+(k-(ids.length-1)/2)*gap:y,o={tick:s.tick,cid:id,kind,x:kind==='advance'?Math.round(x):null,y:kind==='advance'?Math.round(yy):null,chase}
  if(!logOrder(log,s,id,kind,o.x,o.y,chase))log.full=true
  applyOrder(s,o)}
 sound.play(kind==='retreat'?'dash':'go')
}
// --- setting a defence
function place(x,y){
 const id=[...sel][0];if(id==null){tip();return}
 const c=s.cohorts[id];if(x<F.ZONE)toast('Stay behind the dotted line')
 plan[c.idx]=[x,y,plan[c.idx][2]];replan(id)
}
function replan(keep){plan=fixPlan(plan,lay());store.set('plan3',plan);s=createBattle({seed,plan,layout:lay(),def:picks[1],att:picks[0]});sel.clear();if(keep!=null)sel.add(keep);chips();stanceButtons();sound.play('go')}
// --- one sheet for every screen that is mostly words
function sheet({title,sub='',stats='',lines=[],name=false,buttons=[]}){
 $('stitle').textContent=title;$('ssub').textContent=sub;$('sstats').textContent=stats
 const ul=$('slines');ul.innerHTML='';for(const l of lines){const li=el('li');li.textContent=l;ul.append(li)}
 $('sname').hidden=!name;$('sname').value=me;$('slink').hidden=true
 const row=$('sbtns');row.innerHTML=''
 for(const [text,fn,ghost] of buttons){const b=el('button',ghost?'ghost':'');b.textContent=text;b.onclick=()=>{sound.unlock();sound.play('ui');fn()};row.append(b)}
 go('sheet');$('sheet').scrollTop=0
}
const readName=()=>{me=cleanName($('sname').value);store.set('name',me);return me||'A friend'}
const urlFor=o=>location.href.split('#')[0]+'#d='+pack(o)
async function share(kind,text,url){
 ev('duel_share',kind);const box=$('slink');box.hidden=false;box.value=url
 if(navigator.share){try{await navigator.share({text,url});ev('duel_shared',kind);return}catch(e){if(e&&e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(text+' '+url);toast('Link copied')}catch{box.focus();box.select();toast('Copy the link below')}
}
// --- screens
function home(){
 duel=null;mode='home';REGIONS.forEach((R,i)=>globe.set(i,taken[i]?1:0))
 const n=taken.filter(Boolean).length;$('gcount').textContent=n?`${n} of ${REGIONS.length} regions taken`:'Red regions are held by the computer'
 go('globe')
}
// a region tapped on the globe: attack the computer's defence there, or defend it yourself and send the link
function pickRegion(i){
 if(scene!=='globe')return
 region=i;mode='region';globe.face(i);sound.unlock();sound.play('ui')
 sheet({title:REGIONS[i].name,sub:PLACES[REGIONS[i].place]+' · '+(taken[i]?'taken by you':'held by the computer'),buttons:[
  ['Attack',()=>{duel={v:VERSION,n:'The computer',s:1000+i*7919,t:i,f:regionPicks(i),c:fixPlan(regionPlan(i),REGIONS[i].place),r:null,practice:true};ev('duel_practice','r'+i);brief()}],
  ['Defend it, send a link',setup,1],['Back to Mars',home,1]]})
}
// --- the hangar: all 48 vehicles, three slots
let hside=0,hslot=0,hback=null
function openHangar(side,back){hside=side;hslot=0;hback=back;ev('duel_hangar',side?'defend':'attack');globe.drag=dx=>hangar.turn(dx);go('hangar','hangar');hangarUI(true)}
function hangarUI(jump){
 const p=picks[hside],v=FLEET[p[hslot]];hangar.show(v.i)
 const sl=$('hslots');sl.innerHTML='';p.forEach((k,i)=>{const b=el('button',i===hslot?'on':'',`<small>${i+1}</small>${FLEET[k].name}`);b.onclick=()=>{hslot=i;sound.play('ui');hangarUI(true)};sl.append(b)})
 const cl=$('hclass');cl.innerHTML='';for(const [k,C] of Object.entries(CLASSES)){const b=el('button',k===v.type?'on':'',C.label);b.onclick=()=>{choose(FLEET.find(x=>x.type===k).i,true)};cl.append(b)}
 const li=$('hlist'),keep=li.scrollLeft;li.innerHTML='';for(const x of FLEET.filter(x=>x.type===v.type)){const b=el('button',x.i===v.i?'on':'',x.name);b.onclick=()=>choose(x.i);li.append(b);if(x.i===v.i&&jump)requestAnimationFrame(()=>{li.scrollLeft=b.offsetLeft-li.clientWidth/2+b.offsetWidth/2})}
 li.scrollLeft=keep
 $('hname').innerHTML=`${v.name} <em>${v.n*VEH} in the squad</em>`;$('hrole').textContent=v.role;$('htext').textContent=v.text+(v.air?' Flies over cliffs.':v.lob&&v.tool!=='rocket'?' Fires over cliffs.':'')
 const bar=(n,x)=>`<div><span>${n}</span><i style="--v:${Math.max(.06,Math.min(1,x)).toFixed(2)}"></i></div>`
 $('hstats').innerHTML=bar('Armour',v.hp*v.n/330)+bar('Fire',v.dmg/v.fire*v.n*(v.splash?1.6:1)/40)+bar('Range',v.range/44)+bar('Speed',v.speed/10)
}
function choose(i,jump){picks[hside][hslot]=i;store.set(hside?'dv':'av',picks[hside]);sound.unlock();sound.play('ui');hangarUI(jump)}
function closeHangar(){globe.drag=null;sound.play('go');hback()}
function setup(){seed=rand();mode='setup';plan=fixPlan(plan,lay());fresh({seed,plan,layout:lay(),def:picks[1],att:picks[0]},84);go('setup','setup');ev('duel_setup')}
function backToSetup(){mode='setup';fresh({seed,plan,layout:lay(),def:picks[1],att:picks[0]},84);go('setup','setup')}
function testDefence(){mode='test';fresh({seed,plan,auto:true,layout:lay(),def:picks[1],att:picks[0]},40);speed=2;$('speed').textContent='×2';go('battle','test');ev('duel_test')}
function getLink(){
 mode='setup'
 sheet({title:'Send it',sub:'Your defence of '+REGIONS[region].name+' is set',lines:['Whoever opens the link gets four minutes to take your beacon. Ask them to send the result back.'],name:true,buttons:[
  ['Send the challenge',()=>{const n=readName(),url=urlFor({v:VERSION,n,s:seed,t:region,f:picks[1],c:plan});const made=store.get('mine',[]);if(!made.includes(seed)){made.push(seed);store.set('mine',made.slice(-30));ev('duel_link','made')}
   share('challenge',`${n} has dug in at ${REGIONS[region].name} on Mars. You have four minutes to take the beacon.`,url)}],
  ['Back',backToSetup,1]]})
}
function brief(){
 mode='brief';fresh({seed:duel.s,plan:duel.c,layout:dlay(),def:duel.f,att:picks[0]},88)
 const own=!duel.practice&&store.get('mine',[]).includes(duel.s)
 sheet({title:(duel.practice?'The computer':duel.n)+' holds '+REGIONS[duel.t].name,sub:PLACES[dlay()]+' · take the beacon in '+mmss(F.TIME),name:true,
  lines:[...(own?['This is your own defence. Send the link to someone, or attack it yourself.']:[]),'Against you: '+RIFLES[1]*3+' marines, '+names(duel.f)+'.','You bring: '+RIFLES[0]*3+' marines, '+names(picks[0])+'.','Tap a squad card, then the ground to send it, or a red banner to attack that squad. Destroy the beacon or every defender. Tap the small map to jump there.'],
  buttons:[['Attack',attack],['Choose vehicles',()=>openHangar(0,brief),1],...(duel.practice?[['Back',home,1]]:[])]})
}
function attack(){
 if(!$('sname').hidden)readName()
 tries=store.get('try'+duel.s,0)+1;store.set('try'+duel.s,tries)
 fresh({seed:duel.s,plan:duel.c,layout:dlay(),def:duel.f,att:picks[0]},-96);log={list:[],last:0,full:false};outcome=null
 go('battle','attack');sound.play('go');ev('duel_start',(duel.practice?'practice':'link')+(tries>1?'_retry':''))
}
function finished(r){
 const b=Math.round(100*s.bases[1].hp/F.BASE_HP),left=`${r.left[0]} of ${s.start[0]} attackers left · ${r.left[1]} of ${s.start[1]} defenders · beacon ${b}%`
 sound.play(mode==='replay'?'ui':(r.win===0)===(mode==='attack')?'win':'lose')
 if(mode==='test'){sheet({title:r.win?'Defence held':'Beacon lost',sub:'Test against the computer · '+mmss(r.time),stats:left,lines:['A person will attack differently. Move a squad or change an order, then test again.'],buttons:[['Back to the defence',backToSetup],['Get link',getLink,1]]});return}
 if(mode==='replay'){mismatch=r.win!==duel.r.w;report();return}
 outcome={a:me||'A friend',w:r.win,y:whyCode(r.why),t:r.time,l:r.left,b,k:tries,f:picks[0],o:log.full?[]:log.list}
 ev('duel_end',(duel.practice?'practice_':'link_')+(r.win?'lost':'won'))
 if(duel.practice&&r.win===0){taken[duel.t]=1;store.set('taken',taken)}
 const n=duel.n,title=r.win===0?(r.why==='beacon'?'Beacon taken':'Defence destroyed'):(r.why==='time'?'Out of time':'Attack destroyed')
 sheet({title,sub:(r.win===0?'You beat '+(duel.practice?'the computer':n):(duel.practice?'The computer':n)+' held')+' · '+mmss(r.time),stats:left,
  buttons:duel.practice?[['Back to Mars',home],['Defend it, send a link',()=>{region=duel.t;setup()},1],['Attack again',attack,1]]
   :[['Send '+n+' the result',()=>share('result',r.win===0?`${outcome.a} took your beacon in ${mmss(r.time)}. Watch the battle:`:`Your defence held against ${outcome.a}. Watch the battle:`,urlFor({v:VERSION,n:duel.n,s:duel.s,t:duel.t,f:duel.f,c:duel.c,r:outcome}))],
     ['Your turn: set a defence',()=>{region=duel.t;setup()},1],['Attack again',attack,1]]})
}
function report(){
 mode='report';fresh({seed:duel.s,plan:duel.c,layout:dlay(),def:duel.f,att:duel.r.f},88)
 const r=duel.r
 sheet({title:r.w===0?r.a+' took the beacon':r.a+' was beaten',sub:duel.n+"'s defence of "+REGIONS[duel.t].name+' · '+mmss(r.t)+(r.k>1?' · attempt '+r.k:''),stats:`${r.l[0]} attackers left · ${r.l[1]} defenders left · beacon ${r.b}%`,
  lines:mismatch?['This device played the replay out differently. The result above is the one that counted.']:[],
  buttons:[...(r.o.length?[[mismatch?'Watch again':'Watch the battle',watch]]:[]),['Set a defence',()=>{region=duel.t;setup()},r.o.length?1:0],['Mars',home,1],['Attack this defence',()=>{duel={...duel,r:null};brief()},1]]})
}
function watch(){fresh({seed:duel.s,plan:duel.c,layout:dlay(),def:duel.f,att:duel.r.f},0);replay=readOrders(duel.r.o);replayK=0;speed=2;$('speed').textContent='×2';go('battle','replay');ev('duel_replay')}
function boot(){
 const m=/[#&]d=([A-Za-z0-9_-]+)/.exec(location.hash),d=m?unpack(m[1]):null
 if(d&&!d.old){duel=d;if(d.r){ev('duel_open','result');report()}else{ev('duel_open','challenge');brief()}}
 else{home();if(m)sheet({title:d&&d.old?'Old link':'Damaged link',sub:'Mars Wars',lines:[d&&d.old?'This link was made before the game changed its armies and ground, so it cannot be played now. Ask for a new one.':'Part of this link is missing. Ask your friend to send it again.'],buttons:[['Go to Mars',home]]})}
}
// --- drawing the words over the field
function hud(){
 const tb=$('tags'),setupMode=mode==='setup'
 for(const c of s.cohorts){
  let t=tags.get(c.id)
  if(!t){const e=el('div','tag'+(c.team?' e':''),`<b${c.kind==='marine'?'':' class="v"'}>${label(c)}</b><div class="bar"><i></i></div><small></small>`);e.style.setProperty('--c',c.team?'#e8452c':'#7fe0cf')
   e.addEventListener('pointerdown',ev=>{ev.stopPropagation();sound.unlock()
    if(mode==='setup'){if(c.team)pick(c.id)}
    else if(mode==='attack'&&scene==='battle'){if(c.team){if(sel.size){give('advance',c.mx,c.my,c.id);toast('Attack '+c.name)}}else pick(c.id)}})
   tb.append(e);t={e,i:e.querySelector('i'),st:e.querySelector('small')};tags.set(c.id,t)}
  if(!c.alive){t.e.style.display='none';continue}
  const [x,y,ok]=view.screen(c.mx??c.x,c.my??c.y,view.headH(c))
  t.e.style.display=ok?'':'none';if(!ok)continue
  t.e.style.transform=`translate(${x.toFixed(1)}px,${(y-30).toFixed(1)}px)`;t.i.style.transform=`scaleX(${Math.min(1,c.alive/c.n0*c.hp)})`
  t.e.classList.toggle('sel',sel.has(c.id));t.e.classList.toggle('broken',c.broken)
  const st=setupMode&&c.team?STANCES[c.stance]:'';if(t.st.textContent!==st){t.st.textContent=st;t.st.style.display=st?'':'none'}
 }
 drawBarks()
 let t=tags.get('b');const b=s.bases[1]
 if(!t){const e=el('div','tag base',`<b>Beacon</b><div class="bar"><i></i></div>`);e.style.setProperty('--c','#ff5a4a');tb.append(e);t={e,i:e.querySelector('i')};tags.set('b',t)}
 const [x,y,ok]=view.screen(b.x,b.y,15);t.e.style.display=ok?'':'none';t.e.style.transform=`translate(${x.toFixed(1)}px,${(y-22).toFixed(1)}px)`;t.i.style.transform=`scaleX(${b.hp/b.maxHp})`
 if(capture||frameN%3===0)drawMap()
 if(frameN%6)return
 for(const b of $('chips').children){const c=s.cohorts[b.dataset.c];if(!c)continue;b.classList.toggle('sel',sel.has(c.id));b.classList.toggle('dead',!c.alive);b.classList.toggle('broken',c.broken&&c.alive);b.querySelector('i').style.transform=`scaleX(${c.alive?Math.min(1,c.alive/c.n0*c.hp):0})`}
 $('nd').textContent=s.count[0];$('ne').textContent=s.count[1];$('fbar').firstChild.style.transform=`scaleX(${s.count[0]/Math.max(1,s.count[0]+s.count[1])})`
 const leftT=Math.max(0,F.TIME-s.time);$('clock').textContent=mmss(Math.ceil(leftT));$('clock').classList.toggle('low',leftT<30)
 if(performance.now()>toastT)$('toast').classList.remove('on')
}
// a word over a soldier's head when he acts on his own
const barks=[]
function bark(e){const u=s.units[e.id];if(!u||barks.length>4||Math.hypot(u.x-view.look.x,u.y-view.look.y)>view.look.d*.7||view.look.d>210)return;const q=el('div','bark'+(u.team?' e':''));q.textContent=String(e.word).slice(0,18);$('tags').append(q);barks.push({q,u,t:clock})}
function drawBarks(){for(let i=barks.length-1;i>=0;i--){const b=barks[i],a=clock-b.t;if(a>1.3||a<0||!b.u.alive){b.q.remove();barks.splice(i,1);continue}const [x,y,ok]=view.screen(b.u.x,b.u.y,4.6);b.q.style.display=ok?'':'none';b.q.style.transform=`translate(${x.toFixed(1)}px,${(y-14-a*8).toFixed(1)}px) translate(-50%,-100%)`;b.q.style.opacity=a>1?(1.3-a)/.3:1}}
function consume(){
 view.events(s.events,clock,sel,s)
 for(const e of s.events){
  if(e.type==='bark')bark(e)
  else if(e.type==='fire'){if(fireBudget>0){const d=Math.hypot(e.x-view.look.x,e.y-view.look.y);if(d<view.look.d*.8){fireBudget--;sound.play('fire',.55+e.k*.35)}}}
  else if(e.type==='death'){const d=Math.hypot(e.x-view.look.x,e.y-view.look.y);if(d<view.look.d)sound.play('boom',.35+.2*e.k)}
  else if(e.type==='collapse'){const d=Math.hypot(e.x-view.look.x,e.y-view.look.y);if(d<view.look.d*1.6)sound.play('boom',e.fuel?1:.8)}
  else if(e.type==='broken'){const c=s.cohorts[e.c];toast(c.name+(c.team?' breaks and runs':' is broken. Falling back'))}
  else if(e.type==='result'){const r=e.result;setTimeout(()=>{if(s.result===r)finished(r)},capture?0:1400)}
 }
}
function tick(){
 if(mode==='replay')while(replayK<replay.length&&replay[replayK].tick<=s.tick)applyOrder(s,replay[replayK++])
 step(s);clock+=F.DT;consume()
}
// if a phone cannot hold about 40 frames a second in battle, draw fewer pixels, in two steps at most
let slow=0,seen=0
function pace(dt){if(scene!=='battle'||paused||document.hidden||dt>=.1||view.quality<.5)return;slow+=dt;if(++seen<90)return;const avg=slow/seen;slow=seen=0;if(avg>.026){view.quality*=.66;ev('duel_quality',view.quality.toFixed(2))}}
function loop(now){
 const dt=Math.min(.1,(now-last)/1000||0);last=now;frameN++
 if(scene==='battle'&&!paused&&!s.result){acc+=dt*speed;let n=0;fireBudget=2;while(acc>=F.DT&&n++<8&&!s.result){tick();acc-=F.DT}if(n>=8)acc=0}
 else if(s.result)clock+=dt
 pace(dt)
 if(scene==='sheet')view.look.y=Math.sin(now/5000)*14
 keysPan(dt)
 if(scene==='hangar')hangar.frame(dt)
 else if(scene==='globe'||mode==='region')globe.frame(dt)
 else{view.frame(s,clock,paused?0:dt,scene==='battle'&&!paused&&!s.result?Math.min(1,acc/F.DT):1,sel);hud()}
 requestAnimationFrame(loop)
}
const held=new Set()
function keysPan(dt){
 const x=(held.has('KeyD')||held.has('ArrowRight')?1:0)-(held.has('KeyA')||held.has('ArrowLeft')?1:0),y=(held.has('KeyW')||held.has('ArrowUp')?1:0)-(held.has('KeyS')||held.has('ArrowDown')?1:0)
 if(x||y)pan(-x*dt*700,y*dt*700)
}
function pan(dx,dy){const [mx,my]=view.scale(),p=view.portrait,sx=-dx*mx,sy=dy*my;view.look.x+=p?sy:sx;view.look.y+=p?-sx:sy;view.clamp()}
function bind(){
 const cv=document.querySelector('body>canvas'),pts=new Map();let moved=0,downT=0,spread=0
 cv.addEventListener('pointerdown',e=>{sound.unlock();cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){moved=0;downT=performance.now()}
  if(pts.size===2){const [a,b]=[...pts.values()];spread=Math.hypot(a[0]-b[0],a[1]-b[1])}})
 cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return
  const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY])
  if(pts.size===2){const [a,b]=[...pts.values()],d=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));if(spread){view.look.d*=spread/d;view.clamp()}spread=d;moved=99;pan(dx/2,dy/2)}
  else{moved+=Math.abs(dx)+Math.abs(dy);if(moved>10)pan(dx,dy)}})
 const up=e=>{if(!pts.has(e.pointerId))return;const one=pts.size===1;pts.delete(e.pointerId);spread=0
  if(!(one&&moved<=10&&performance.now()-downT<450))return
  const q=view.pick(e.clientX,e.clientY);if(!q||Math.abs(q[0])>F.W/2+6||Math.abs(q[1])>F.H/2+6)return
  if(scene==='setup')place(q[0],q[1]);else if(scene==='battle'&&mode==='attack'){if(sel.size)give('advance',q[0],q[1]);else tip()}}
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);spread=0})
 cv.addEventListener('wheel',e=>{e.preventDefault();view.look.d*=Math.exp(e.deltaY*.0012);view.clamp()},{passive:false})
 addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='INPUT')return;held.add(e.code);if(scene==='battle'&&(e.code==='Escape'||e.code==='KeyP'))setPaused(!paused)})
 addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>held.clear())
 mapC.addEventListener('pointerdown',e=>{e.stopPropagation();mapC.setPointerCapture(e.pointerId);mapC.on=1;mapGo(e)});mapC.addEventListener('pointermove',e=>{if(mapC.on)mapGo(e)});for(const n of ['pointerup','pointercancel'])mapC.addEventListener(n,()=>{mapC.on=0})
 $('oall').onclick=()=>{const own=s.cohorts.filter(c=>c.team===0&&c.alive);if(sel.size>=own.length)sel.clear();else for(const c of own)sel.add(c.id);sound.play('ui');tip()}
 $('ohold').onclick=()=>give('hold');$('oback').onclick=()=>give('retreat')
 for(const b of $('stances').children)b.onclick=()=>{const id=[...sel][0];if(id==null){toast('Tap a squad first');return}const c=s.cohorts[id];plan[c.idx][2]=+b.dataset.k;replan(id)}
 $('btest').onclick=testDefence;$('blink').onclick=getLink;$('bhome').onclick=home;$('bveh').onclick=()=>openHangar(1,backToSetup);$('hdone').onclick=closeHangar
 $('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('speed').textContent='×'+speed}
 $('pause').onclick=()=>setPaused(true);$('resume').onclick=()=>setPaused(false)
 $('quit').onclick=()=>{setPaused(false);if(mode==='test')backToSetup();else if(mode==='replay')report();else if(duel)brief();else home()}
 $('slink').onfocus=()=>$('slink').select()
 const lens=v=>{view.lens=v;store.set('lens',v);$('lens').textContent=v?'Lens on':'Lens off'};lens(store.get('lens',true));$('lens').onclick=()=>lens(!view.lens)
 addEventListener('hashchange',()=>location.reload())
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene==='battle'&&!s.result)setPaused(true)});addEventListener('contextmenu',e=>e.preventDefault())
}
window.gm={hurt,hurtWork,get s(){return s},get view(){return view},get scene(){return scene},get mode(){return mode},get outcome(){return outcome},get duel(){return duel},sel,urlFor,
 run(n){for(let i=0;i<n&&!s.result;i++)tick()},draw(){view.frame(s,clock,1/60,1,sel);hud()},give,pick,place,setup,attack,watch,testDefence,home,pickRegion,get globe(){return globe},drawGlobe(){globe.frame(.016)},openHangar,choose,drawHangar(dt=.016){hangar.frame(dt)},picks,fresh}
