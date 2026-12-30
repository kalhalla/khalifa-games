// Black Fedora, test 1: one street, one kill.
import * as T from 'three'
import {SUN,paper,lin,clamp,lerp,ease,rnd,pick,angTo,dist,hyp,Marks,Ghosts,Blood} from './kit.js'
import {loadPeople,Rig,Guns,Crowd,SCALE} from './people.js'
import {City} from './city.js'
import {createBoom} from './boom.js'
import {sound} from './sound.js'
const $=id=>document.getElementById(id),Q=new URLSearchParams(location.search),{sin,cos,min,max,abs,PI,atan2,hypot,floor}=Math
const COL={red:lin('#ff1f2a'),gold:lin('#ffb400'),blue:lin('#1f6bff'),white:[1,.97,.9],foe:lin('#ff2f5b'),grey:[.45,.4,.5]}
// ---------- picture
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});let PR=min(devicePixelRatio||1,2);R.setPixelRatio(PR);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;document.body.prepend(R.domElement);const CV=R.domElement
R.info.autoReset=false;const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,600)
const PEACH=new T.Color('#f7c7ae');scene.fog=new T.Fog(PEACH,60,330)
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);[[0,'#7f8fd0'],[.3,'#c79fce'],[.5,'#f7a99b'],[.66,'#ffc98f'],[.78,'#ffe3b0'],[1,'#ffd9a6']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;scene.background=t}
const sun=new T.DirectionalLight('#ffd6a0',3.0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target,new T.HemisphereLight('#d6ccff','#e8b0a4',2.15))
const disc=new T.Mesh(new T.CircleGeometry(17,40),new T.MeshBasicMaterial({color:'#fff1c0',fog:false}));disc.position.set(30,33,215);disc.lookAt(0,5,0);scene.add(disc)
const boom=createBoom(scene,()=>0,paper,null),marks=new Marks(scene),ghosts=new Ghosts(scene),blood=new Blood(scene),guns=new Guns(scene),crowd=new Crowd(scene,64)
const BT=boom.tools
// ---------- state
let city=null,P=[],peds=[],rockets=[],later=[],S={},learned=false,bloodOn=true
try{bloodOn=localStorage.bf_blood!=='0';learned=localStorage.bf_done==='1'}catch(e){}
const WEP={pistol:{range:13,dmg:36,rate:.42,spread:.035,snd:'pistol'},minigun:{range:20,dmg:15,rate:.065,spread:.085,snd:'mini'},rocket:{range:30,dmg:170,rate:2.3,spread:.01,snd:'rocket'},rifle:{range:60,dmg:45,rate:2,spread:0,snd:'rifle'}}
const after=(s,f)=>later.push({t:S.t+s,f})
const agents=()=>P.filter(p=>p.team===0&&!p.dead),foes=()=>P.filter(p=>p.team===1&&!p.dead),chosen=()=>agents().filter(p=>S.sel<0||p.no===S.sel)
function person(o){const p={team:1,x:0,z:0,y:0,yaw:0,hp:60,max:60,weapon:'pistol',path:[],order:null,d:{red:0,gold:0,blue:0},dur:{red:10,gold:10,blue:10},last:{red:-99,gold:-99,blue:-99},crash:0,cd:rnd(.3,.9),crouch:0,aim:0,aimDir:new T.Vector3(0,0,1),speed:0,recoil:0,flash:0,down:0,up:-1,vx:0,vy:0,vz:0,lean:0,flat:0,sp:0,roll:0,think:rnd(.2),mode:'',modeT:0,cover:null,trail:0,dead:false,rest:false,spin:0,...o};p.rig=new Rig(scene,p.suit||(p.team?'white':'black'));P.push(p);return p}
// ---------- hints and buttons. Five words at most
let hintT=null;function hint(s,c='',hold=0){const h=$('hint');clearTimeout(hintT);if(!s){h.classList.remove('on');return}h.textContent=s;h.dataset.c=c;h.classList.add('on');if(hold)hintT=setTimeout(()=>h.classList.remove('on'),hold*1000)}
function show(c,pulse=true){const b=$(c);if(!b.classList.contains('show')){b.classList.add('show');sound.play('show')}if(pulse)setTimeout(()=>{if(!S.used[c])b.classList.add('pulse')},450)}
const NUM=[17,41,63,88],HAT='<svg viewBox="0 0 40 40"><path d="M3 20c6-3 9-3 9-4l2-9c1-3 4-2 6-1 2-1 5-2 6 1l2 9c0 1 3 1 9 4-5 4-29 4-34 0zM12 24h16l-1 6c-1 5-4 8-7 8s-6-3-7-8z"/></svg>'
const GUN={pistol:'<path d="M14 3h26v6H24l-2 6h-7l2-6h-3z"/>',minigun:'<path d="M3 4h14v8H3zM18 4h26v2H18zM18 7h26v2H18zM18 10h26v2H18z"/>',rocket:'<path d="M2 3l5 2h28V3l9 5-9 5v-2H7l-5 2z"/>'}
function faces(){const q=$('squad');q.innerHTML='';P.filter(p=>p.team===0).forEach(p=>{const b=document.createElement('button');b.className='face';b.innerHTML=HAT+`<b>${NUM[p.no]}</b><svg class="gun" viewBox="0 0 46 16">${GUN[p.weapon]}</svg><i></i>`;b.setAttribute('aria-label','Agent '+NUM[p.no]);b.onpointerdown=e=>{e.stopPropagation();select(S.sel===p.no?-1:p.no)};q.append(b);p.face=b})
 const a=document.createElement('button');a.id='all';a.className='face';a.textContent='All';a.onpointerdown=e=>{e.stopPropagation();select(-1)};q.append(a);select(S.sel)}
function select(n){if(n>=0&&!P.some(p=>p.team===0&&p.no===n&&!p.dead))return;S.sel=n;sound.play('tap');for(const p of P)if(p.face)p.face.classList.toggle('sel',!p.dead&&(n<0||p.no===n));$('all')?.classList.toggle('sel',n<0)}
// ---------- doses
function take(c,who,free){
 const list=who||chosen();if(!list.length)return;S.used[c]=true;$(c).classList.remove('pulse')
 for(const p of list){const again=S.t-p.last[c]<24&&!free;p.dur[c]=(p.team?7:10)*(again?.6:1)*(S.lesson===c?1.35:1);p.d[c]=p.dur[c];p.last[c]=S.t;p.crash=0;p.pop=S.t;p.popC=c;p.owe=again?1.6:1;BT.seed(p.x*7+S.t*9);BT.star(S.t,p.x,1.6,p.z,1.5,.16,c==='red'?0xff2030:c==='gold'?0xffc020:0x3a80ff);if(c==='blue'){p.mode='';p.think=0;p.path=[];p.cover=null}}
 if(!who){sound.play(c);S.slow=max(S.slow,.18);if(S.lesson===c)lessonTaken(c)}}
const mul=p=>(p.d.red>0?2:1)*(p.crash>0?.55:1),reach=p=>WEP[p.weapon].range*(p.d.gold>0?2.3:1)*(p.crash>0?.8:1)
// ---------- damage
function splash(x,y,z,dx,dz,n,big){if(!blood.on)return;for(let i=0;i<n;i++){const v=rnd(2,big?9:6),a=atan2(dx,dz)+rnd(-.7,.7);BT.chip(S.t,x,y,z,sin(a)*v,rnd(1,big?8:5),cos(a)*v,rnd(3,6),rnd(.06,.15),.05,rnd(.06,.13),0,pick([0xb01020,0x8c0c1a,0xc8202c]),0,2)}
 for(let i=0;i<n/2;i++){const a=atan2(dx,dz)+rnd(-.5,.5),v=rnd(5,12);BT.streak(S.t,x,y,z,sin(a)*v,rnd(0,4),cos(a)*v,.28,.07,.8,0xd01525,9,1)}
 const d=rnd(.8,2.2);blood.add(S.t+.12,x+dx*d,z+dz*d,rnd(.35,.7)*(big?1.4:1),.15,atan2(dx,dz)+PI/2+PI/2,rnd(1.2,2))}
function hurt(p,dmg,dx,dz,force=0,up=0){
 if(p.dead)return;if(p.d.blue>0)dmg*=.4;p.hp-=dmg;p.flash=1;p.hitT=S.t;if(p.team===0){if(S.guard&&p.hp<34)p.hp=34;if(S.done&&p.hp<20)p.hp=20;S.hurt=min(1,S.hurt+dmg/60);S.heat=1}
 if(p.hp<=0)die(p,dx,dz,force,up);else if(force>4)knock(p,dx,dz,force,up)}
function knock(p,dx,dz,f,up){p.down=1;p.flat=-PI/2;p.sp=rnd(20);p.up=-1;p.vx=dx*f;p.vz=dz*f;p.vy=max(up,2);p.y=max(p.y,.02);p.rest=false;p.downT=S.t;p.path=[];p.yaw=atan2(-dx,-dz)}
function die(p,dx,dz,force,up){
 p.dead=true;p.hp=0;S.kills+=p.team;const f=max(force,2.2);knock(p,dx,dz,f,max(up,rnd(1.5,3)));p.spin=force>5?rnd(5,10):rnd(1,2.5);p.d.red=p.d.gold=p.d.blue=0;sound.play('hit');splash(p.x,p.y+1.3,p.z,dx,dz,force>5?14:9,true);p.face?.classList.add('dead');p.face?.classList.remove('sel')
 if(p.team===0){S.lost++;if(S.sel===p.no)select(-1)}
 if(p.boss)targetDead(p)}
function killPed(q,dx,dz,force,up){if(q.st==='dead')return;q.st='dead';S.civ++;q.vx=dx*force;q.vz=dz*force;q.vy=max(up,2);q.y=.1;q.spin=rnd(3,9);q.t0=S.t;splash(q.x,1.2,q.z,dx,dz,6,force>5);sound.play('scream')}
function scare(x,z,r){for(const q of peds)if(q.st!=='dead'&&hyp(q.x-x,q.z-z)<r&&q.st!=='gone'){if(q.st!=='run'){q.st='run';if(rnd()<.18)sound.play('scream',.7)}q.fx=x;q.fz=z;q.calm=S.t+9}}
function shards(b,q,n=5){const X=b.x+q.x*b.s,Z=b.z+q.z*b.s,out=b.side<0?1:-1,g=q.glass,c=g?0xbfe9f2:new T.Color(q.color).getHex();for(let i=0;i<n;i++){const s=g?rnd(.12,.38):rnd(.2,min(1.1,q.s*.45));BT.chip(S.t,X+out*.2,q.y+rnd(-.5,.5),Z+rnd(-.6,.6)*min(2,q.s),out*rnd(1,6),rnd(0,5),rnd(-3,3),rnd(5,8),s,g?.03:s*rnd(.3,.6),s*rnd(.5,1),0,c,0,2)}if(!g)BT.lobe(S.t,X+out*.3,q.y,Z,out*1.5,.3,0,rnd(.8,1.4),.3,rnd(.7,1.2),.3,3,0xe8d8cc)}
function hitBuilding(b,x,y,z,r,dmg,quiet){
 if(b.down)return 0;const lx=(x-b.x)*b.s,lz=(z-b.z)*b.s,P3=b.geo.attributes.position;let n=0,gl=0,lo=1e9,hi=-1;for(const q of b.bits){if(q.core||q.gone)continue;const dx=max(0,abs(q.x-lx)-.2),d=hypot(dx,q.y-y,(q.z-lz)*(q.s>6?.6:1));if(d>r+(q.s>6?.4:0))continue;q.hp-=dmg*(q.glass?3:1);if(q.hp>0)continue;q.gone=true;n++;if(q.glass)gl++;P3.array.fill(-50,q.f*3,(q.f+q.c)*3);for(let i=q.f*3;i<(q.f+q.c)*3;i++)P3.array[i]=i%3===1?-3:0;lo=min(lo,q.f);hi=max(hi,q.f+q.c);if(n<9)shards(b,q,n<4?5:3)}
 if(hi>0){P3.clearUpdateRanges();P3.addUpdateRange(lo*3,(hi-lo)*3);P3.needsUpdate=true}if(gl)sound.play('glass',min(1,.4+gl*.2));return n}
function hitCar(c,d){if(!c.alive)return;c.hp-=d;if(c.hp<35&&c.burn<0){c.burn=S.t}if(c.hp<=0)blowCar(c)}
function blowCar(c){if(!c.alive)return;c.alive=false;c.burn=S.t;S.cars++;city.char(c);boom.burst({kind:'vehicle',t:S.t,p:{x:c.x,y:.8,z:c.z},k:.62,seed:c.x*31+c.z,dir:null});c.vy=8.5;c.spin=rnd(-1,1)>0?3.4:-3.4;c.y=.05;c.v=0;sound.play('boom');blast(c.x,c.z,6,150,c);if(c.boss){if(S.boss&&!S.boss.dead){if(S.boss.inCar){S.boss.rig.root.visible=true;S.boss.inCar=false;S.boss.x=c.x;S.boss.z=c.z;S.boss.y=1}die(S.boss,.5,.6,7,11)}chain()}city.stale=true}
function hitProp(p,d,dx=0,dz=0){if(!p.alive)return;p.hp-=d;if(p.hp>0)return;p.alive=false;city.place(p);city.stale=true
 if(p.k==='pump'){boom.burst({kind:'vehicle',t:S.t,p:{x:p.x,y:1,z:p.z},k:.55,seed:p.x*3+p.z,dir:null});sound.play('boom');blast(p.x,p.z,5,140,p);if(!S.fuel){S.fuel=S.t;after(.75,stationUp)}return}
 const c={lamp:[0xfff0dc,0xffd993],tree:[0x6fbf9c,0x7b5646],planter:[0xf3e2d3,0x6b4c43,0xff8f9e],kiosk:[0xffcf6b,0xe8503f],bench:[0xf58f7c],meter:[0x2ba39b]}[p.k],h={lamp:5,tree:4,planter:1,kiosk:2.4,bench:.8,meter:1.2}[p.k];for(let i=0;i<12;i++)BT.chip(S.t,p.x+rnd(-.5,.5)*(p.hw||.5),rnd(.2,h),p.z+rnd(-.5,.5)*(p.hd||.5),dx*4+rnd(-3,3),rnd(1,6),dz*4+rnd(-3,3),rnd(6,9),rnd(.15,.6),rnd(.1,.35),rnd(.15,.5),0,pick(c),0,2);for(let i=0;i<4;i++)BT.lobe(S.t,p.x,rnd(.3,h*.6),p.z,rnd(-1.5,1.5),.5,rnd(-1.5,1.5),rnd(.8,1.5),.3,1,.4,3,0xe8d8cc);sound.play('hit')}
// everything within r of a blast
function blast(x,z,r,dmg,src){
 scare(x,z,30);S.heat=1;for(const p of P){if(p.inCar)continue;const d=dist(p,{x,z});if(d>r||p.y>5&&!p.dead)continue;const u=1-d/r,dx=(p.x-x)/(d||1),dz=(p.z-z)/(d||1);if(p.dead){if(p.rest)p.rest=false;p.vx+=dx*7*u;p.vz+=dz*7*u;p.vy=5+6*u;p.y=max(p.y,.05);p.spin=rnd(4,10)}else hurt(p,dmg*(.35+.65*u)*(p.team===0?.55:1),dx,dz,5+7*u,4+7*u)}
 for(const q of peds){const d=hyp(q.x-x,q.z-z);if(d<r&&q.st!=='gone')q.st==='dead'?(q.vy=6,q.y=.1,q.spin=6):killPed(q,(q.x-x)/(d||1),(q.z-z)/(d||1),5+8*(1-d/r),5+6*(1-d/r))}
 for(const c of city.cars)if(c!==src&&c.alive){const d=hyp(c.x-x,c.z-z);if(d<r+1.8){const h=dmg*(1.1-d/(r+3));after(.12+d*.05,()=>hitCar(c,h))}}
 for(const p of city.props)if(p!==src&&p.alive){const d=hyp(p.x-x,p.z-z);if(d<r)after(d*.025,()=>hitProp(p,dmg*(1.2-d/r),(p.x-x)/(d||1),(p.z-z)/(d||1)))}
 for(const b of city.B)if(!b.down){const cx=clamp(x,b.x0,b.x1),cz=clamp(z,b.z0,b.z1),d=hyp(cx-x,cz-z);if(d<r){hitBuilding(b,cx,1.6,cz,(r-d)*.75,dmg);}}}
function burst(x,y,z,o){// a rocket lands
 boom.burst({kind:'shell',t:S.t,p:{x,y,z},k:1,seed:S.t*77+x,dir:null});if(y>2){BT.fireball(S.t,x,y,z,7,1.5,1.2,.6);BT.sparks(S.t,x,y,z,10,14,.5,.12,1.8)}boom.scar({x,z},2.6,x*3+z);sound.play('boom',.9);S.slow=max(S.slow,.05);blast(x,z,4.6,170,null)
 if(o&&o.bits&&!o.down){hitBuilding(o,x,y,z,3.6,400);if(o.type==='station'){if(!S.fuel){S.fuel=S.t;after(.3,stationUp)}}else{o.hp--;if(o.hp<=0)fall(o,{x:-o.side,z:.1});else smokeAt(o,x,y,z)}}if(o&&o.car)hitCar(o,200);if(o&&o.k)hitProp(o,400)}
function smokeAt(b,x,y,z){(b.fires||=[]).push([x+b.side*.7,y,z,S.t,rnd(90)])}
function fall(b,dir,wait=0){if(b.down||b.falling)return;b.falling=true;const go=()=>{
  b.down=true;b.hp=0;S.falls++;b.mesh.visible=false;b.cut=0;boom.shatter({geometry:b.geo,matrix:b.mesh.matrixWorld,t:S.t,dir:{x:dir.x,z:dir.z},k:1,seed:b.z*7+b.x});const k=clamp(b.h/13,.6,1.7);boom.burst({kind:'building',t:S.t,p:{x:b.x-b.side*2,y:2,z:b.z},k,seed:b.z*3,dir});sound.play('fall');sound.play('big',.7);S.slow=max(S.slow,.5)
  const lean=min(9,b.h*.3);after(.9,()=>{for(const p of P)if(!p.inCar&&p.x>b.x0-1-(b.side>0?lean:0)&&p.x<b.x1+1+(b.side<0?lean:0)&&p.z>b.z0-2&&p.z<b.z1+2)hurt(p,120,-b.side,.2,7,5);for(const q of peds)if(q.st!=='gone'&&q.x>b.x0-1-(b.side>0?lean:0)&&q.x<b.x1+1+(b.side<0?lean:0)&&q.z>b.z0-2&&q.z<b.z1+2)killPed(q,-b.side,.2,6,5);const fx=b.side<0?b.x1:b.x0;for(let i=-1;i<2;i++)blast(fx-b.side*2,b.z+i*b.len*.3,4,120,null)})
  scare(b.x,b.z,45);const m=rubble(b);b.rub=[b.x0,b.x1,b.z0,b.z1];city.stale=true;b.pile=m;b.pileT=S.t}
 wait?after(wait,go):go()}
function rubble(b){const g=new T.BoxGeometry(1,1,1).toNonIndexed(),n=90,p=[],N=[],C=[],M=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),cols=[...b.colors,'#fff0dc','#7a6d80','#5c5164','#8f8292'];for(let i=0;i<n;i++){const u=rnd(-1,1),w=rnd(-1,1),r=max(abs(u),abs(w)),h=(1-r*r)*min(4.5,b.h*.24),s=rnd(.8,3),c=lin(pick(cols)),k=rnd(.6,1);M.compose(v.set(u*b.dep*.56,h*rnd(.35,1),w*b.len*.54),q.setFromEuler(e.set(rnd(-.6,.6),rnd(6.3),rnd(-.6,.6))),new T.Vector3(s,s*rnd(.15,.5),s*rnd(.4,1.1)));for(let j=0;j<36;j++){v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(M);p.push(v.x,v.y,v.z);v.fromBufferAttribute(g.attributes.normal,j).transformDirection(M);N.push(v.x,v.y,v.z);C.push(c[0]*k,c[1]*k,c[2]*k)}}
 const G=new T.BufferGeometry();G.setAttribute('position',new T.Float32BufferAttribute(p,3));G.setAttribute('normal',new T.Float32BufferAttribute(N,3));G.setAttribute('color',new T.Float32BufferAttribute(C,3));const m=new T.Mesh(G,guns.m.pistol.material);m.position.set(b.x,0,b.z);m.scale.y=.01;m.castShadow=m.receiveShadow=true;city.g.add(m);return m}
function stationUp(){const b=city.station;if(b.down)return;for(const p of city.pumps)if(p.alive){p.alive=false;city.place(p)}boom.burst({kind:'fuel',t:S.t,p:{x:b.x+4,y:1,z:b.z},k:1.15,seed:41,dir:null});b.down=b.falling=true;b.mesh.visible=false;boom.shatter({geometry:b.geo,matrix:b.mesh.matrixWorld,t:S.t,dir:{x:.7,z:.4},k:1.7,seed:9});S.falls++;S.big=S.t;sound.play('big');flash(.8);S.slow=max(S.slow,.7);blast(b.x+4,b.z,13,190,null);const m=rubble({...b,h:4});b.pile=m;b.pileT=S.t;b.rub=[b.x0,b.x1,b.z0,b.z1];city.stale=true
 S.cine={x:-7,z:-134,W:27,until:S.t+7};S.fires.push([b.x+3,.6,b.z,S.t+1,2.2,60,5],[b.x-3,.6,b.z-6,S.t+2,1.3,50,8]);if(!city.tower.down)fall(city.tower,{x:.75,z:.62},1.7)}
let fl=0;const flash=v=>{fl=max(fl,v)}
// ---------- shooting
function impact(o,x,y,z,dx,dz,dmg,wep){
 boom.burst({kind:'hit',t:S.t,p:{x,y:y-.4,z},k:.3,seed:x*9+z+S.t});if(!o||o.shutter){if(o)sound.play('ping');return}
 if(o.bits)hitBuilding(o,x,y,z,wep==='minigun'?.75:.5,dmg*1.3);else if(o.car){sound.play('ping');hitCar(o,dmg*.55)}else if(o.k)hitProp(o,dmg*(wep==='minigun'?1:.8),dx,dz)}
function shoot(p,t){// t: {x,z,y,obj?,who?}
 const w=WEP[p.weapon],m=p.rig.muzzle,g=p.rig.gun;p.recoil=1;p.cd=w.rate*rnd(.9,1.15)/(p.d.red>0?2:1)*(p.team?2.2:1);m.set(0,.05,p.weapon==='minigun'?1.35:p.weapon==='rocket'?1.2:.6).applyQuaternion(g.q).add(g.p)
 const ty=t.y??1.35,dx=t.x-p.x,dz=t.z-p.z,d=hyp(dx,dz)||1;let spread=w.spread*(p.d.red>0?1.9:1)*(p.d.gold>0?.25:1)*(p.crash>0?2:1)*(p.team?2.1:1);const a=atan2(dx,dz)+rnd(-1,1)*spread,ux=sin(a),uz=cos(a)
 boom.burst({kind:'muzzle',t:S.t,p:{x:m.x,y:m.y,z:m.z},k:p.weapon==='rocket'?.9:p.weapon==='minigun'?.42:.3,seed:S.t*91+p.x});sound.play(p.team&&p.weapon==='pistol'?'enemy':w.snd,p.team?.8:1);scare(p.x,p.z,22);S.heat=1
 if(p.weapon==='rocket'){const s=25,T0=hypot(d,ty-m.y)/s;rockets.push({x:m.x,y:m.y,z:m.z,vx:ux*s,vz:uz*s,vy:(ty-m.y)/T0,life:t.who||t.obj?d/s+.6:T0,t:0,own:p,aimAt:t});BT.lobe(S.t,p.x-ux,m.y,p.z-uz,-ux*5,.5,-uz*5,1,.3,1.1,.4,3,0xdccfc2);return}
 if(p.weapon!=='rifle')BT.chip(S.t,g.p.x,g.p.y,g.p.z,-uz*2+rnd(-.5,.5),rnd(2,4),ux*2+rnd(-.5,.5),4,.05,.05,.14,0,0xe8b23c,0,3)
 let L=d+(t.obj?3:14),hit=null,hx,hz,hy=ty;const high=(p.y>3||ty>3)
 if(high){hx=t.x;hz=t.z;if(t.who)hit={who:t.who};else hit={o:t.obj};L=d}
 else{const low=t.who&&t.who.crouch>.5,r=city.ray(p.x,p.z,ux,uz,L,low?.6:1.35,1.7,p.inCar);L=r.t;hit=r.o?{o:r.o}:null
  const scan=(q,R)=>{const ex=q.x-p.x,ez=q.z-p.z,f=ex*ux+ez*uz;if(f<.4||f>L)return false;if(abs(ex*uz-ez*ux)>R)return false;L=f;return true}
  for(const q of P)if(!q.dead&&q.team!==p.team&&!q.inCar&&q.y<2&&(q.crouch<.5||low&&t.who===q)&&scan(q,.5))hit={who:q};for(const q of peds)if(q.st!=='dead'&&q.st!=='gone'&&q!==p&&scan(q,.42))hit={ped:q}
  hx=p.x+ux*L;hz=p.z+uz*L;hy=hit?.o?.bits?(t.obj?rnd(.6,min(hit.o.h,5.5)):rnd(.7,3)):hit?.o?rnd(.3,min(1.2,hit.o.h)):1.3}
 // tracer
 const D=hypot(hx-m.x,hy-m.y,hz-m.z)||1,v=85,c=p.team?0xff5a6e:p.d.gold>0?0xffe08a:0xfff0b0;BT.streak(S.t,m.x,m.y,m.z,(hx-m.x)/D*v,(hy-m.y)/D*v,(hz-m.z)/D*v,max(.03,D/v),p.weapon==='rifle'?.11:.07,min(4,D*.5),c,0,0)
 const dmg=w.dmg*(p.team&&p.weapon==='pistol'?.24:1)
 if(hit?.who)after(D/v,()=>{const q=hit.who;splash(q.x,q.y+1.35,q.z,ux,uz,p.weapon==='rifle'?8:4);sound.play('hit',.7);hurt(q,dmg,ux,uz,p.weapon==='rifle'?6.5:p.weapon==='minigun'&&q.hp<=dmg?5:0,p.weapon==='rifle'?3:2.5)})
 else if(hit?.ped)after(D/v,()=>killPed(hit.ped,ux,uz,4,2.5));else if(hit?.o)after(D/v,()=>impact(hit.o,hx,hy,hz,ux,uz,dmg,p.weapon));else if(!hit&&!high)boom.burst({kind:'hit',t:S.t+D/v,p:{x:hx,y:0,z:hz},k:.2,seed:hx*7})}
function sees(p,q){if(p.y>3||q.y>3)return true;return city.clear(p,q)}
function turnTo(p,yaw,dt){const k=p.d.gold>0?3.2:p.d.red>0?16:9,d=angTo(p.yaw,yaw);p.yaw+=clamp(d,-k*dt,k*dt);return abs(d)<.16}
// ---------- the killer off his leash, and the rivals: pick a man, find cover, dive in, look up, fire
function brain(p,dt){
 const en=p.team?agents():foes().filter(q=>!q.boss||S.stage!=='x');p.think-=dt;p.modeT-=dt
 if(p.think<=0){p.think=.35;let b=null,bs=1e9;for(const q of en){if(q.inCar)continue;const s=dist(p,q)+(sees(p,q)?0:9)+(q===p.foe?-3:0)+(q.boss?-4:0);if(s<bs){bs=s;b=q}}
  // the leash is off: now and then the nearest person will do
  if(p.team===0&&rnd()<.07){for(const q of peds)if(q.st==='run'&&hyp(q.x-p.x,q.z-p.z)<9&&city.clear(p,q)){b=q;break}}
  p.foe=b;const bad=p.cover&&(!p.cover.o.alive&&!p.cover.o.car||p.cover.o.burn>0||b&&!shields(p.cover,b));if(b&&(!p.cover||bad)&&p.modeT<.5){const c=findCover(p,b,en);if(c){p.cover=c;p.path=city.path(p,c);p.mode='run'}else if(!p.path.length&&dist(p,b)>reach(p)*.85)p.path=city.path(p,b).slice(0,2)}}
 const b=p.foe;if(!b){p.crouch=0;p.path=[];p.cover=null;p.mode='';return null}if(b.st==='dead'||b.dead){p.foe=null;return null}
 if(p.mode==='run'){p.crouch=0;const e=p.path[p.path.length-1];if(p.path.length===1&&e&&hyp(e.x-p.x,e.z-p.z)<2.3&&!p.dive){p.dive=.42;sound.play('roll')}if(!p.path.length){p.mode='hide';p.modeT=rnd(.15,.5);p.dive=0}else return p.team||p.d.blue>0?b:null}
 if(p.mode==='hide'){p.crouch=1;if(p.modeT<=0){p.mode='peek';p.modeT=(p.team?rnd(.8,1.6):rnd(1.6,2.6))*(p.weapon==='rocket'?.8:1)}return null}
 if(p.mode==='peek'){p.crouch=0;if(p.modeT<=0&&p.cover){p.mode='hide';p.modeT=p.team?rnd(1,2.2):rnd(.3,.7)}}else if(p.cover){p.mode='hide';p.modeT=.3}
 return dist(p,b)<reach(p)*1.05&&sees(p,b)?b:(p.cover&&dist(p,b)>reach(p)&&p.modeT<.1?(p.cover=null,null):null)}
function shields(c,e){const o=c.o,dx=e.x-c.x,dz=e.z-c.z,l=hyp(dx,dz)||1;for(let i=1;i<9;i++){const x=c.x+dx/l*i*.3,z=c.z+dz/l*i*.3;if(abs(x-o.x)<o.hw&&abs(z-o.z)<o.hd)return true}return false}
function findCover(p,foe,en){let b=null,bs=1e9;const list=[...city.props.filter(q=>q.alive&&q.cover),...city.cars.filter(c=>c.alive&&!c.boss&&c!==S.ride2&&c.burn<0)];for(const o of list){if(abs(o.z-p.z)>20)continue;for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]]){const c={o,x:o.x+sx*(o.hw+.62),z:o.z+sz*(o.hd+.62)};if(city.blocked(c.x,c.z)||!shields(c,foe))continue;const d=dist(p,c),e=dist(c,foe);if(d>17)continue;if(P.some(q=>q!==p&&!q.dead&&(q.cover&&hyp(q.cover.x-c.x,q.cover.z-c.z)<1||dist(q,c)<.9)))continue;let s=d*1.0+max(0,e-reach(p)*.9)*4+max(0,5-e)*4;for(const q of en)if(q!==foe&&!shields(c,q))s+=2.2;if(s<bs){bs=s;b=c}}}return b}
// ---------- a person, every frame
function step(p,dt){
 for(const c of ['red','gold','blue'])if(p.d[c]>0){p.d[c]-=dt;if(p.d[c]<=0){p.d[c]=0;if(!p.dead){p.crash=5*(p.owe||1);if(p.team===0&&S.t-(S.crashT||-9)>1){S.crashT=S.t;sound.play('crash')}if(c==='blue'){p.crouch=0;p.mode='';p.cover=null;p.foe=null}}}}
 if(p.crash>0)p.crash-=dt;p.flash*=Math.exp(-dt*16);p.recoil*=Math.exp(-dt*18);p.cd-=dt
 if(p.inCar)return
 // thrown, or lying where he fell
 if(p.down){p.speed=0;p.aim=0;if(!p.rest){p.vy-=15*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.lean=p.y>.12?p.lean-p.spin*dt:p.lean+angTo(p.lean,p.flat)*min(1,dt*13);const b=city.B.find(b=>!b.down&&p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1);const fy=b&&p.y>b.h-.8?b.h+.3:0;if(b&&!fy){p.x+=(abs(p.x)<abs(b.side<0?b.x1:b.x0)?0:(b.side<0?b.x1:b.x0)-p.x+(b.side<0?.4:-.4));p.vx*=-.3}
   if(p.y<=fy){p.y=fy;if(p.vy<-4&&!p.bounced){p.vy*=-.28;p.bounced=true;p.vx*=.5;p.vz*=.5}else{p.vy=0;const k=Math.exp(-dt*5);p.vx*=k;p.vz*=k;{const L=p.flat;p.lean=((p.lean+PI)%6.2832+6.2832)%6.2832-PI;p.lean+=angTo(p.lean,L)*min(1,dt*13)}if(abs(p.vx)+abs(p.vz)<.2&&abs(angTo(p.lean,p.flat))<.04){p.rest=true;p.lean=p.flat;p.bounced=false;if(p.dead&&fy===0)blood.add(S.t,p.x,p.z,rnd(1,1.5),3)}}}}
  else if(!p.dead){if(p.up<0){if(S.t-p.downT>.9)p.up=.0}else{p.up+=dt*2.3*mul(p);p.lean+=angTo(p.lean,0)*min(1,dt*7);if(p.up>2.1){p.down=0;p.up=-1;p.y=0;if(p.back){const b=p.back;p.back=null;go(p,b.x,b.z);p.forced=true}}}}
  return}
 const wild=p.d.blue>0||p.ai;let foe=null,face=null
 if(wild&&S.stage!=='arrive'&&!p.runner)foe=brain(p,dt)
 else{if(!p.runner)p.crouch=0;if(p.order){const o=p.order,t=o.who||o.obj;if(o.who?o.who.dead:o.obj.bits?o.obj.down:!o.obj.alive){p.order=null;p.path=[]}else{const q=aimAt(p,o),d=hypot(q.x-p.x,q.z-p.z,(q.y||0)>3?q.y-1:0),ok=d<reach(p)*.98&&(o.obj||sees(p,o.who));if(ok){p.path=[];foe=q;foe.t=o}else{p.repath=(p.repath||0)-dt;if(p.repath<=0){p.repath=.7;p.path=city.path(p,o.who||{x:q.x+(o.obj?.bits?-o.obj.side*1.5:0),z:q.z})}}}}}
 // walk
 let sp=0;if(p.path.length){const n=p.path[0],dx=n.x-p.x,dz=n.z-p.z,d=hyp(dx,dz);let v=(p.base||4.1)*mul(p)*(p.dive>0?1.7:1)*(p.d.blue>0?1.35:1);if(d<.12+v*dt){p.path.shift();if(!p.path.length)p.forced=false}else{let nx=p.x+dx/d*v*dt,nz=p.z+dz/d*v*dt;if(city.open<.16&&(p.z+33)*(nz+33)<=0||city.open<.16&&abs(nz+33)<.7&&p.z>-33){p.path=[];nz=p.z}else{p.x=nx;p.z=nz;sp=v}face=atan2(dx,dz)}}
 if(p.dive>0){p.dive-=dt;p.lean=lerp(p.lean,p.dive>0?1.05:0,min(1,dt*16))}else p.lean*=Math.exp(-dt*14)
 p.speed=lerp(p.speed,sp,min(1,dt*12))
 // keep apart
 for(const q of P)if(q!==p&&!q.dead&&!q.inCar&&!q.down){const dx=p.x-q.x,dz=p.z-q.z,d=hyp(dx,dz);if(d<.8&&d>.001){const u=(.8-d)*.5*min(1,dt*10);const X=p.x+dx/d*u,Z=p.z+dz/d*u;if(!city.blocked(X,Z)){p.x=X;p.z=Z}}}
 if(foe){const f=foe.t?foe:{x:foe.x,z:foe.z,y:foe.y>3?foe.y+1.2:undefined,who:foe};const d=hyp(f.x-p.x,f.z-p.z)||1,ok=turnTo(p,atan2(f.x-p.x,f.z-p.z),dt);p.aim=1;p.aimDir.set((f.x-p.x)/d,((f.y??1.3)-(p.y+1.45))/d,(f.z-p.z)/d).normalize();p.foeXY=f;if(ok&&p.cd<=0&&(p.rig.aimW>.8)&&(!foe.t||true)){if(p.weapon!=='rocket'||hyp(f.x-p.x,f.z-p.z)>4.8)shoot(p,{x:f.x,z:f.z,y:f.y,who:f.who||(f.t&&f.t.who),obj:f.obj||(f.t&&f.t.obj)});else if(p.d.blue>0||p.ai)p.cd=.5}}
 else{p.aim=0;p.foeXY=null;if(face!==null)turnTo(p,face,dt)}}
// where on a thing to point
function aimAt(p,o){if(o.who)return {x:o.who.x,z:o.who.z,y:o.who.y>3?o.who.y+1.2:undefined};const b=o.obj;if(b.bits){const x=b.side<0?b.x1:b.x0;return {x:b.open?b.x+3:x,z:clamp(o.z??p.z,b.z0+1,b.z1-1),y:clamp((o.y??2.5)+rnd(-.4,.4),1,b.h-1)}}return {x:b.x,z:b.z,y:b.car?.8:1}}
function go(p,x,z){p.order=null;p.path=city.path(p,{x,z})}
// ---------- the crowd
function populate(){peds=[];for(let i=0;i<60;i++){const s=i%2?1:-1,q={x:s*rnd(5.5,7.6),z:i<8?rnd(-46,-76):rnd(-80,-172),fem:rnd()<.5,yaw:0,ph:rnd(6),v:rnd(1.1,1.7),dir:rnd()<.5?1:-1,st:'walk',y:0,roll:0,up:0,calm:0,vx:0,vy:0,vz:0,lane:0};q.lane=q.x;if(i>49){q.z=-88+pick([-6,6])+rnd(-1,1);q.x=rnd(-40,40);q.cross=q.z}peds.push(q);crowd.dress(i,q.fem)}}
function walkers(dt){let i=0;for(const q of peds){let st=0;
  if(q.st==='walk'){st=.55;if(q.cross){q.x+=q.dir*q.v*dt;if(abs(q.x)>42)q.dir=-Math.sign(q.x);q.yaw=q.dir>0?PI/2:-PI/2}else{q.z+=q.dir*q.v*dt;if(q.z<-176)q.dir=1;if(q.z>-42)q.dir=-1;q.yaw=q.dir>0?0:PI;q.x+=(q.lane-q.x)*dt}q.ph+=dt*q.v*4.2;q.up=max(0,q.up-dt*2)}
  else if(q.st==='run'){st=1;const v=4.6+q.v,side=abs(q.z+88)<9&&!(abs(q.fz+88)<12&&abs(q.fx)>9);let dx=0,dz=0;if(side||abs(q.x)>9){dx=Math.sign(q.x||1)}else dz=q.z>q.fz?1:-1;if(q.z<-184)dx=Math.sign(q.x);q.x+=dx*v*dt+(abs(q.x)<8&&!dx?(clamp(q.lane,-6.8,6.8)-q.x)*dt*2:0);q.z+=dz*v*dt;q.z=clamp(q.z,-186,-37);q.yaw+=angTo(q.yaw,atan2(dx,dz))*min(1,dt*9);q.ph+=dt*17;q.up=min(1,q.up+dt*5);if(abs(q.x)>48||q.z<-185)q.st='gone';if(S.t>q.calm){q.st='walk';q.cross=abs(q.x)>8.4?q.z:0;q.dir=q.cross?Math.sign(q.x):dz||1}}
  else if(q.st==='dead'){if(q.y>0||q.vy>0){q.vy-=15*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.roll+=q.spin*dt;for(const b of city.B)if(!b.down&&q.x>b.x0&&q.x<b.x1&&q.z>b.z0&&q.z<b.z1){q.x=b.side<0?b.x1+.3:b.x0-.3;q.vx=0}if(q.y<=0){q.y=0;q.vy=0;q.vx=q.vz=0;q.roll=PI/2;blood.add(S.t,q.x,q.z,rnd(.8,1.3),3)}}}
  if(q.st==='gone')continue;if(abs(q.z-V.z)>42)continue;crowd.put(i,q.x,q.y+(q.st==='dead'&&q.y<=0?.16:0),q.z,q.yaw,q.st==='dead'?-q.roll:q.st==='run'?.14:0,0,q.ph,st,q.st==='dead'?.5:q.up,q.fem);if(q.slot!==i){q.slot=i;for(const [k,a] of crowd.C.entries()){q.c||=[];}}i++}
 crowd.flush(i)}
// ---------- camera: close while it is quiet, wider when the shooting starts
const V={x:0,z:0,W:9.5,az:.42,azT:.42,pitch:.76,zoom:1,d:40,intro:1,fx:0,fz:0,fy:0}
const asp0=()=>cam.aspect
function camera(dt,rdt){
 const A=agents(),L=S.cine&&S.t<S.cine.until?S.cine:null,sel=S.sel>=0?A.filter(p=>p.no===S.sel):A;S.heat=max(0,S.heat-rdt/4.5);let x=V.x,z=V.z,W=9.5
 if(L){x=L.who?L.who.x:L.x;z=L.who?L.who.z:L.z;W=L.W}
 else if(A.length){const Z=sel.length?sel:A;x=Z.reduce((a,p)=>a+p.x,0)/Z.length;z=Z.reduce((a,p)=>a+p.z,0)/Z.length;let span=0;for(const p of A)span=max(span,dist(p,{x,z}));W=lerp(9.5,14,ease(S.heat*2))+clamp(span-4,0,5)*.8;if(S.preview)W=max(W,S.preview==='gold'?24:14)
  // look towards the trouble
  const F=foes().filter(q=>!q.inCar&&dist(q,{x,z})<34);if(F.length&&(S.heat>0||S.stage==='ambush'||S.stage==='target')){const fx=F.reduce((a,p)=>a+p.x,0)/F.length,fz=F.reduce((a,p)=>a+p.z,0)/F.length,d=hyp(fx-x,fz-z),k=min(asp0()<1?4.6:7,d*.3)/max(d,.1);x+=(fx-x)*k*.7;z+=(fz-z)*k}else if(S.goal){const d=dist(S.goal,{x,z})||1,k=min(3.5,d*.35)/d;x+=(S.goal.x-x)*k*.5;z+=(S.goal.z-z)*k}else z-=1.5*cos(V.az)
  if(S.lookUp){x=lerp(x,S.lookUp.x+2,.45);z=lerp(z,S.lookUp.z,.37);W=max(W,18)}}
 const k=1-Math.exp(-rdt*(L?(L.fast||3.2):2.6));V.x=lerp(V.x,x,k);V.z=lerp(V.z,z,k);V.W=lerp(V.W,W*(L?1:V.zoom),1-Math.exp(-rdt*(L?3.6:1.7)));V.az+=(V.azT-V.az)*(1-Math.exp(-rdt*7))
 const asp=cam.aspect,tn=Math.tan(15*PI/180);V.d=max(V.W/(2*tn*asp),V.W*1.15/(2*tn));const c=cos(V.pitch),X=V.x+sin(V.az)*c*V.d,Y=sin(V.pitch)*V.d,Z=V.z+cos(V.az)*c*V.d
 // leave the bottom of a tall screen to the buttons
 const off=asp<1?V.d*tn*.20:V.d*tn*.05,ox=-sin(V.az)*0,lift=-off/ (sin(V.pitch));const sx=sin(V.az)*lift*-1*-1,sz=cos(V.az)*lift*-1*-1
 cam.position.set(X-sx*-1,Y,Z-sz*-1);const tx=V.x-sx*-1,tz=V.z-sz*-1;cam.lookAt(tx,.6,tz)
 if(V.intro>0){// the opening shot looks the other way, into the sun, then swings round
  const u=ease(1-V.intro),a=lerp(PI-.20,V.az,u),r=lerp(9.5,V.d,ease(u*1.15)),h=lerp(1.15,Y,ease(u)),q=new T.Vector3(lerp(.3,tx,u)+sin(a)*r*lerp(1,c,u),h,lerp(0,tz,u)+cos(a)*r*lerp(1,c,u));cam.position.copy(q);cam.lookAt(lerp(.75,tx,u),lerp(asp<1?3.3:2.3,.6,u),lerp(0,tz,u));cam.fov=lerp(asp<1?46:34,30,u)}else cam.fov=30
 const s=boom.shake();if(s>.004){const t=performance.now()*.05,m=s*V.W*.028;cam.position.x+=sin(t*1.7)*m;cam.position.y+=sin(t*2.3+1)*m;cam.position.z+=sin(t*1.3+2)*m}
 cam.near=V.intro>0?.3:max(1,V.d-48);cam.far=V.intro>0?420:V.d+75;cam.updateProjectionMatrix();cam.updateMatrixWorld();scene.fog.near=V.intro>0?30:V.d+14;scene.fog.far=V.intro>0?330:V.d+120;paper.env.haze.value.set(V.intro>0?20:V.d+12,.004);disc.visible=V.intro>0
 // the sun follows, in whole shadow texels
 const half=V.intro>0?34:clamp(V.W*1.75,20,46),q=half*2/sun.shadow.mapSize.x*4,cx=Math.round(V.x/q)*q,cz=Math.round((V.z-(V.intro>0?-14:V.W*.35))/q)*q;sun.target.position.set(cx,0,cz);sun.position.set(cx,0,cz).addScaledVector(SUN,90);const sc=sun.shadow.camera;if(sc.right!==half){sc.left=sc.bottom=-half;sc.right=sc.top=half;sc.near=10;sc.far=190;sc.updateProjectionMatrix()}
 // see through whatever stands in front of somebody who matters
 const eye=cam.position;for(const b of city.B){let hide=false;if(!b.down&&V.intro<=0){const look=(px,py,pz)=>{let a=0,e=1;for(const [o,t,l,h] of [[eye.x,px,b.x0-.9,b.x1+.9],[eye.y,py,0,b.top],[eye.z,pz,b.z0,b.z1]]){const d=t-o;if(abs(d)<1e-6){if(o<l||o>h)return false}else{let p=(l-o)/d,q=(h-o)/d;if(p>q)[p,q]=[q,p];a=max(a,p);e=min(e,q)}}return a<e};if(look(V.x,.8,V.z))hide=true;else for(const p of P)if(!p.inCar&&(!p.dead||S.t-p.downT<2)&&abs(p.z-V.z)<36&&p.y<3&&look(p.x,p.y+.9,p.z)){hide=true;break}if(!hide&&S.goal&&look(S.goal.x,.2,S.goal.z))hide=true}
  b.cut=clamp(b.cut+(hide?1:-1)*rdt*4.5);b.mesh.material.userData.u.uCut.value=b.cut*.93}}
// ---------- the lesson plan
const POS={move:[[0,0]],shutter:[[0,-14]],sniper:[[0,-37]],arrive:[[0,-72]],ambush:[[-1,-74],[1,-74],[-1.6,-72],[1.6,-72]],target:[[-1.4,-99],[1,-99.5],[-2.4,-96],[2.2,-96.5]]},ORDER=['move','shutter','sniper','arrive','ambush','target']
const ARMS=['pistol','minigun','rocket','pistol']
function reset(stage){
 for(const p of P)p.rig.free();P=[];peds=[];rockets=[];later=[];if(city)city.free3();boom.clear();blood.clear();city=new City(scene);const at=ORDER.indexOf(stage)
 S={t:(S.t||0)+20,stage:'',sel:-1,used:{},kills:0,civ:0,falls:0,cars:0,lost:0,heat:0,hurt:0,slow:0,fires:[],cine:null,goal:null,start:S.start||0,snip:0,tries:0,check:stage,taps:S.taps||0};blood.on=bloodOn
 POS[stage].forEach(([x,z],i)=>agent(i,x,z));populate();V.x=POS[stage][0][0];V.z=POS[stage][0][1];V.W=9.5;for(const c of ['red','gold','blue'])$(c).classList.remove('show','pulse','weak');$('squad').classList.toggle('on',at>=4);faces();hint('')
 if(learned||at>1)show('red',false);if(learned||at>2)show('gold',false);if(learned||at>4)show('blue',false);if(at>3)S.ride=ride(true);if(at>1){city.setShutter(0);S.shutDone=true}if(at>=2&&at<4)sniper();enter(stage)}
function agent(no,x,z){return person({team:0,no,x,z,yaw:PI,hp:100,max:100,weapon:ARMS[no]})}
function sniper(){S.sniper=person({x:-9.5,z:-64,y:10.32,weapon:'rifle',yaw:0,hp:30,roof:true})}
function enter(s){
 S.stage=s;S.st=S.t;S.goal=null;S.lesson='';S.lookUp=null
 if(s==='move'){hint('Tap to walk');S.goal={x:0,z:-9}}
 if(s==='shutter'){S.goal={x:0,z:-38};S.lesson='red';if(!S.sniper)sniper()}
 if(s==='sniper'){S.goal={x:-1,z:-58};S.lesson='gold';S.check='sniper'}
 if(s==='arrive'){S.check='arrive';S.lesson='';hint('Your squad','',3);S.ride=ride();}
 if(s==='ambush'){S.check='ambush';S.lesson='blue';S.goal={x:0,z:-84};S.armed=false}
 if(s==='target'){S.check='target';S.goal={x:0,z:-107};S.armed=false}
}
function lessonTaken(c){
 hint('');const a=agents();if(c==='red')S.dash=true
 if(c==='gold')after(.35,()=>{if(S.sniper&&!S.sniper.dead)for(const p of a){p.back=null;p.order={who:S.sniper};p.path=[];p.repath=0}})
 if(c==='blue'){S.guard=false;S.lesson='';S.blueT=S.t}}
// the black car that brings the other three
function ride(parked){const c=city.car(parked?2.6:-46,parked?-76.5:-89.6,parked?PI:PI/2,'#1a1820','#1a1820',true);c.hp=150;S.ride2=c;if(parked){city.stale=true;return c}city.moving=c;c.route=[[-6,-89.6],[-1,-88.4],[1.6,-84.6],[2.6,-79],[2.6,-76.5]];c.v=17;sound.play('engine');return c}
function drive(c,dt){const n=c.route[0];if(!n){c.v=0;return true}const dx=n[0]-c.x,dz=n[1]-c.z,d=hyp(dx,dz),left=c.route.reduce((a,r,i)=>a+(i?hyp(r[0]-c.route[i-1][0],r[1]-c.route[i-1][1]):d),0);c.v=c.flee?min(c.v+9*dt,15):max(2.5,min(c.v,Math.sqrt(2*16*left)));if(d<c.v*dt+.35)c.route.shift();const a=atan2(dx,dz);c.ry+=clamp(angTo(c.ry,a),-3.6*dt,3.6*dt);c.x+=dx/d*c.v*dt;c.z+=dz/d*c.v*dt;c.roll=clamp(angTo(c.ry,a)*.25,-.1,.1);if(c.v>6&&abs(angTo(c.ry,a))>.15)BT.lobe(S.t,c.x-sin(c.ry)*2.2,.2,c.z-cos(c.ry)*2.2,0,.4,0,.7,.2,.7,.4,3,0xe8dce0);for(const q of peds)if(q.st!=='dead'&&hyp(q.x-c.x,q.z-c.z)<1.7&&c.v>5)killPed(q,sin(c.ry),cos(c.ry),9,6);city.setCar(c);city.box(c);return false}
const HOLES=[[-7.8,-101,-5.7,-98.5],[7.8,-101,5.6,-97.5],[-7.8,-107,-5.9,-105],[7.8,-107,5.9,-104.5],[-7.6,-111,-1.9,-108],[7.6,-110,2.2,-101.5]]
function ambush(){S.armed=true;scare(0,-104,34);scare(0,-88,12);S.guard=true;S.heat=1;S.ambT=S.t;S.goal=null;for(const p of agents()){p.path=[];p.order=null}hint('Ambush!','',2.2);sound.play('glass');sound.play('tyres',.5);HOLES.forEach((h,i)=>after(i*.13,()=>{const p=person({x:h[0],z:h[1],yaw:0,ai:true,hp:58,weapon:'pistol',base:5});p.mode='';const b=city.B.find(b=>b.z===-106&&b.side===Math.sign(h[0]));hitBuilding(b,b.side<0?b.x1:b.x0,1.3,h[1],1.7,500)}))}
function bring(){S.armed=true;S.goal=null;const z=-130;S.boss=person({x:8,z,suit:'teal',boss:true,runner:true,hp:80,weapon:'pistol',base:3.0,yaw:-PI/2});hint('Kill him','',3);sound.play('show');S.bossT=S.t;for(const [i,o] of [[0,[7.6,-127.6]],[1,[7.6,-132.6]]])after(.25+i*.2,()=>{const g=person({x:o[0],z:o[1],yaw:-PI/2,ai:true,hp:85,weapon:'pistol',base:4.4});after(1.3,()=>{if(!g.dead)take('red',[g],true)})})
 S.boss.path=city.path(S.boss,{x:-7.4,z:-129.5});S.cine={who:S.boss,W:10,until:S.t+1.7,fast:4.5};S.slow=.0}
function targetDead(p){S.done=true;$('hud').style.visibility='hidden';S.doneT=S.t;hint('');S.slow=1.1;S.deep=true;S.cine={who:p,W:7.5,until:S.t+.55,fast:9};flash(.35);after(.65,()=>{if(city.getaway.alive)hitCar(city.getaway,999)});after(1.6,chain)}
function chain(){if(S.chained)return;S.chained=true;after(.45,()=>{const p=city.pumps.filter(p=>p.alive)[0];if(p)hitProp(p,999);else if(!S.fuel){S.fuel=S.t;stationUp()}});after(4,()=>{if(!city.tower.down)fall(city.tower,{x:.75,z:.62})})}
function lesson(dt){
 const A=agents(),a=A[0],s=S.stage;if(!a){if(!S.over&&!S.done){S.over=S.t}if(S.over&&S.t-S.over>1.8&&!S.card)card(false);if(!S.done)return}
 // nudge: a button left alone for eight seconds pulses again
 if(s==='move'){if(a.z<-7.5&&S.goal.z===-9){hint('');enter('shutter')}}
 // the shutter drops the moment anyone crosses the red line
 if(!S.shutDone){const zone=A.some(p=>p.z<-20&&p.z>-33.2),o0=city.open;if(zone){if(!S.drop){S.drop=true;sound.play('clang',.3)}city.setShutter(max(0,city.open-dt/2.4));if(floor(o0*12)!==floor(city.open*12))sound.play('roll')}else if(!A.some(p=>p.z<=-33.2)){S.drop=false;city.setShutter(min(1,city.open+dt/1.1))}
  if(o0>0&&city.open===0){sound.play('clang');BT.skirt(S.t,0,-33,10,3,5,.7,1);if(s==='shutter'&&zone){S.tries++;hint('Too slow');after(.7,()=>{for(const p of agents())if(p.z>-33){go(p,0,-16.5);p.forced=true}});S.offer=true}}
  if(s==='shutter'&&city.open>.97&&!A.some(p=>p.z<-19)){if(S.offer){S.offer=false;show('red');hint('Take the red','red')}if(S.dash&&a.d.red>2.6){S.dash=false;for(const p of A)go(p,0,-38)}}
  if(A.some(p=>p.z<-34.2)){S.shutDone=true;S.slam=true;if(s==='shutter'){hint('');enter('sniper')}}}
 else if(city.open>0){const o=city.open;city.setShutter(max(0,o-dt/.35));if(city.open===0)sound.play('clang')}
 if(s==='sniper'){const q=S.sniper;if(q.dead){if(!S.goldDone){S.goldDone=true;hint('');S.lookUp=null;after(2,()=>{if(S.stage==='sniper'){for(const p of agents())if(p.z>-66)go(p,0,-66);enter('arrive')}})}}
  else{const v=A.find(p=>p.z<-50.3&&!p.down);if(v&&!(v.d.gold>0)){q.lock=(q.lock||0)+dt;S.lookUp=q;S.heat=1;q.mark=v;if(q.lock>.95){q.lock=0;v.path=[];v.order=null;v.back={x:4.0,z:-45.6};S.guard=true;shoot(q,{x:v.x,z:v.z,y:1.4,who:v});q.recoil=1;S.snip++;hint('Out of range');after(2.2,()=>{if(S.stage==='sniper'&&!q.dead){show('gold');hint('Take the gold','gold')}})}}else{q.lock=0;q.mark=null}const t=v||a;turnTo(q,atan2(t.x-q.x,t.z-q.z),dt);q.aim=1;q.aimDir.set(t.x-q.x,1.3-q.y-1.4,t.z-q.z).normalize();if(S.snip)S.lookUp=q;if(a.d.gold>0){S.lookUp=q;S.heat=1}}}
 if(s==='arrive'){const c=S.ride;if(c.route){if(drive(c,dt)){c.route=null;city.moving=null;city.stale=true;sound.play('tyres',.6);[[1,1.1,-78.2],[2,4.2,-75.6],[3,4.2,-78]].forEach(([n,x,z],i)=>after(.25+i*.28,()=>{const p=agent(n,x,z);go(p,[0,-1.5,1.4,2.6][n]-(n===3?1.5:0),[0,-73.2,-72.6,-71][n]);sound.play('tap')}));after(1.5,()=>{$('squad').classList.add('on');faces();S.stage==='arrive'&&enter('ambush')})}else if(floor(S.t*4)%4===0&&c.v>8&&!c.sq){c.sq=1;sound.play('tyres')}}}
 if(s==='ambush'){if(!S.armed){if(A.some(p=>p.z<-80.5))ambush()}else{const n=foes().filter(p=>p!==S.sniper).length;if(!S.used.blue&&S.t-S.ambT>4.6&&!S.offered){S.offered=true;if(!$('blue').classList.contains('show')){show('blue');hint('Let them loose','blue')}else{S.guard=false}}
   if(S.used.blue&&n&&S.blueT&&S.t-S.blueT>15&&!S.nag){S.nag=true;hint('Tap a man. Shoot him.','',4)}if(n===0&&S.t-S.ambT>2&&!S.clear){S.clear=S.t;hint('');S.guard=false;S.lesson='';for(const p of A)p.hp=max(p.hp,70);after(1.8,()=>enter('target'))}}}
 if(s==='target'){if(!S.armed){if(A.filter(p=>p.z<-100).length>=Math.ceil(A.length/2))bring()}else if(!S.done){const b=S.boss,c=city.getaway;if(!b.inCar&&!b.down&&!b.dead){if(!b.path.length){if(hyp(b.x+7.4,b.z+129.5)<1.2&&c.alive){b.inCar=true;b.rig.root.visible=false;S.inT=S.t;sound.play('engine')}else b.path=city.path(b,{x:-7.4,z:-129.5})}}
   if(b.inCar&&c.alive){if(!c.route&&S.t-S.inT>3.4){c.route=[[-9.6,-126],[-6.4,-122.2],[-2.6,-124.5],[-2.6,-130],[-6,-134],[-13.2,-133.5]];c.flee=true;c.v=1;city.moving=c;sound.play('tyres')}if(c.route){drive(c,dt);if(hyp(c.x+13.2,c.z+133.5)<2.6||!c.route.length){c.route=null;blowCar(c)}}}}}
 if(S.done&&S.t-S.doneT>9&&!S.card)card(true)}
function card(win){S.card=true;hint('');const m=max(0,S.t-S.start);$('eh').textContent=win?(S.lost?'He’s dead.':'He’s dead.'):'All dead.';$('es').innerHTML=(win?[['Time',floor(m/60)+':'+String(floor(m%60)).padStart(2,'0')],['Rivals killed',S.kills],['Bystanders killed',S.civ],['Buildings down',S.falls],['Agents lost',S.lost]]:[['Rivals killed',S.kills]]).map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');$('end').classList.add('on');$('hud').style.visibility='hidden';if(win){learned=true;try{localStorage.bf_done='1'}catch(e){}}S.win=win;try{window.kgEvent&&kgEvent(win?'win':'fail',S.check)}catch(e){}}
$('again').onclick=()=>{$('end').classList.remove('on');$('hud').style.visibility='';const w=S.win,st=S.start;reset(w?'move':S.check);S.start=w?S.t:st+20;V.intro=0}
// ---------- rings, lines, glows
function draw(dt){
 marks.begin(S.t);ghosts.begin();guns.begin();const pv=S.preview
 for(const p of P){if(p.inCar)continue;const far=abs(p.z-V.z)>48;if(!far||!p.rest){if(!(p.dead&&p.rest&&p.still)){p.rig.update(dt,p.gold===undefined?Object.assign(p,{gold:0}):p);p.still=p.dead&&p.rest&&S.t-p.downT>2.5}}p.rig.root.visible=!far;if(far)continue
  if(!p.dead){guns.put(p.weapon,p.rig.gun.p,p.rig.gun.q,p.weapon==='pistol'?lerp(1.5,1,V.intro):1.25)}else if(p.rest)guns.put(p.weapon,{x:p.x+.8,y:.12,z:p.z+.3,isVector3:true},p.rig.gun.q)
  if(p.dead)continue;const h=p.rig.head
  if(p.team===0){const me=S.sel<0||S.sel===p.no,c=p.d.red>0?COL.red:p.d.gold>0?COL.gold:p.d.blue>0?COL.blue:p.crash>0?COL.grey:COL.white,wob=p.crash>0?sin(S.t*22)*.07:0;if(!p.down&&S.stage)marks.ring(p.x+wob,p.z,.78,me?.11:.05,c,me?.95:.4)
   let k=0;for(const n of ['red','gold','blue'])if(p.d[n]>0)marks.arc(p.x,p.z,.98+.2*k++,p.d[n]/p.dur[n],COL[n],1)
   if(S.t-(p.pop||-9)<.5){const u=(S.t-p.pop)/.5;marks.ring(p.x,p.z,.8+u*3.2,.35*(1-u),COL[p.popC],1-u,.1)}}
  else{const c=COL.foe;marks.gem(p.x,p.z,.72,c,.9);if(p.d.red>0)marks.arc(p.x,p.z,1,p.d.red/p.dur.red,COL.red,1);if(p.boss){const b=.18*sin(S.t*6);ghosts.put(h.x,h.y+1.25+b,h.z,.42,.42,2,1,COL.foe,1);marks.ring(p.x,p.z,1.2+.12*sin(S.t*6),.12,c,1)}}
  // red: he leaves himself behind
  if(p.d.red>0&&!p.down){p.trail-=dt;p.tr||=[];if(p.trail<=0){p.trail=.035;p.tr.push([p.x,p.z,S.t]);if(p.tr.length>9)p.tr.shift()}for(const [x,z,t] of p.tr){const u=1-(S.t-t)/.34;if(u>0&&hyp(x-p.x,z-p.z)>.35)ghosts.put(x,1.2,z,.62,1.32,0,-.4,COL.red,.42*u)}}
  if(p.d.blue>0){const fx=sin(p.yaw)*.16,fz=cos(p.yaw)*.16;ghosts.put(h.x+fx,h.y-.05,h.z+fz,.85,.6,1,.6,[.25,.55,1],1);ghosts.put(h.x+fx,h.y-.05,h.z+fz,.34,.16,1,.7,[.85,.95,1],1)}
  // gold: how far he reaches, and what he is pointing at
  const gp=pv==='gold'&&p.team===0&&(S.sel<0||S.sel===p.no);if(p.team===0&&(p.d.gold>0||gp)){const u=gp?1:ease((p.dur.gold-p.d.gold)*1.4),r=WEP[p.weapon].range*lerp(1,2.3,u);marks.ring(p.x,p.z,r,.16,COL.gold,.85,.08,gp);if(p.d.gold>0)for(const q of foes())if(!q.inCar&&dist(p,q)<r){marks.line(p.x,p.z,q.x,q.z,.07,COL.gold,q.y>3?.9:.55);const H=q.rig.head;ghosts.put(H.x,H.y-.3,H.z,.75,.75,3,3,COL.gold,1)}}
  if(pv==='red'&&p.team===0){marks.ring(p.x,p.z,4.1,.1,COL.white,.7,.08,true);marks.ring(p.x,p.z,8.2,.14,COL.red,.9,.08,true)}
  if(pv==='blue'&&p.team===0){const f=foes().sort((a,b)=>dist(p,a)-dist(p,b))[0];const c=f?findCover(p,f,foes()):null;if(c){marks.ring(c.x,c.z,.7,.12,COL.blue,1,.08,true);marks.line(p.x,p.z,c.x,c.z,.08,COL.blue,.9)}if(f)marks.line(p.x,p.z,f.x,f.z,.05,COL.blue,.6)}
  if(p.order&&p.team===0&&!p.down){const o=p.order.who||p.order.obj;if(!p.order.obj?.bits)marks.ring(o.x,o.z,1.05+.08*sin(S.t*9),.1,COL.white,.9,.09);if(p.order.who&&dist(p,o)>reach(p)&&S.t-(p.orderT||0)<1.3)marks.ring(p.x,p.z,reach(p),.09,COL.white,.65,.08,true)}}
 // the rifleman's sight
 const q=S.sniper;if(q&&!q.dead){const h=q.rig.head;ghosts.put(h.x,h.y+1.1,h.z,.32,.32,2,1,COL.foe,1);if(q.mark){const v=q.mark,w=.05+.12*q.lock;for(let i=0;i<14;i++){const u=i/14+((S.t*1.4)%1)/14;ghosts.put(lerp(h.x,v.x,u),lerp(h.y-.2,1.5,u),lerp(h.z,v.z,u),.16,.16,1,.4,COL.foe,.9)}marks.ring(v.x,v.z,1.9-1.1*q.lock,.13,COL.foe,1)}if(S.goldDone===undefined&&S.stage==='sniper')marks.line(-8,-50.3,8,-50.3,.1,COL.foe,S.snip?.9:.35)}
 if(S.stage==='shutter'||S.stage==='move'){const on=S.drop?(floor(S.t*8)%2?1:.35):.8;marks.line(-8,-20,8,-20,.17,COL.red,on)}
 if(S.goal){const u=(S.t*.8)%1;marks.ring(S.goal.x,S.goal.z,1.15,.14,COL.white,.95);marks.ring(S.goal.x,S.goal.z,1.15+u*1.1,.1,COL.white,1-u);marks.disc(S.goal.x,S.goal.z,1,COL.white,.4)}
 if(S.tap&&S.t-S.tap.t<.4){const u=(S.t-S.tap.t)/.4;marks.ring(S.tap.x,S.tap.z,.25+u*.7,.12*(1-u)+.03,COL.white,1-u)}
 marks.end();ghosts.end();guns.end()}
// ---------- one step of the world
function sim(dt){
 S.t+=dt;boom.begin(S.t,cam,{d:V.d,x:-V.z,y:-V.x});blood.time.value=S.t
 for(let i=later.length-1;i>=0;i--)if(later[i].t<=S.t){const f=later.splice(i,1)[0].f;f()}
 if(S.stage)lesson(dt);for(const p of P)step(p,dt)
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.t+=dt;const l=hyp(r.vx,r.vz)*dt,ux=r.vx*dt/l,uz=r.vz*dt/l;let end=r.t>=r.life,o=null;const h=city.ray(r.x,r.z,ux,uz,l+.2,min(r.y,1.9),0);if(h.o&&!(r.t<.12&&h.o.h<2)){end=true;o=h.o;r.x+=ux*h.t;r.z+=uz*h.t}else{r.x+=r.vx*dt;r.z+=r.vz*dt;r.y+=r.vy*dt}for(const q of P)if(!q.dead&&q.team!==r.own.team&&!q.inCar&&abs(q.y+1-r.y)<2&&dist(q,r)<1)end=true
  BT.star(S.t,r.x,r.y,r.z,.6,.05,0xffb040,.3);BT.lobe(S.t,r.x-ux*.5,r.y,r.z-uz*.5,rnd(-.3,.3),.3,rnd(-.3,.3),rnd(.7,1.1),.14,rnd(.35,.6),.3,3,0xd9ccc4,.12);BT.chip(S.t,r.x,r.y,r.z,0,0,0,dt*1.2,.2,.2,.7,-9,0xe2483a,0,0);if(end){rockets.splice(i,1);burst(r.x,max(.3,r.y),r.z,o)}}
 for(const c of city.cars){if(c.y>0||c.vy>0){c.vy-=13*dt;c.y+=c.vy*dt;c.roll+=c.spin*dt;if(c.y<=0){c.y=0;c.vy=0;c.roll=Math.round(c.roll/PI)*PI*0+(abs(c.roll)>1.6?PI:0);if(c.roll>3)c.y=0;c.pitch=.05;sound.play('clang',.7);BT.skirt(S.t,c.x,c.z,8,1.5,4,.7,1)}city.setCar(c);if(c.roll>3&&c.y===0){c.mesh.position.y=1.5}}if(c.burn>0)boom.fire(c.x,.7,c.z,c.alive?.3:.62,S.t-c.burn,c.alive?99:30,abs(c.z*3|0));if(c.alive&&c.burn>0&&S.t-c.burn>2.6)hitCar(c,99)}
 for(const b of city.B){if(b.pile)b.pile.scale.y=clamp((S.t-b.pileT-.5)/1.3,.01,1);if(b.fires&&!b.down)for(const f of b.fires.slice(-3))boom.fire(f[0],f[1],f[2],.38,S.t-f[3],16,f[4])}
 for(const f of S.fires)if(S.t>f[3])boom.fire(f[0],f[1],f[2],f[4],S.t-f[3],f[5],f[6])
 walkers(dt);boom.end()}
let last=0,acc=0,fr=0,ft=0,_=0;const perf=Q.has('perf');if(perf)$('perf').style.display='block'
function tick(rdt){// one picture
 if(V.intro>0&&S.stage)V.intro=max(0,V.intro-rdt/1.7)
 let k=1;if(S.slow>0){S.slow-=rdt;k=S.deep?.22:.35;if(S.slow<=0)S.deep=false}if(S.preview)k=.12;let dt=rdt*k;const n=max(1,Math.ceil(dt/.034));S.k=k;for(let i=0;i<n;i++)sim(dt/n);camera(dt,rdt);draw(dt)
 fl=max(0,fl-rdt*2.4);$('flash').style.opacity=fl;S.hurt=max(0,S.hurt-rdt*1.4);$('hurt').style.opacity=S.hurt*.6;sound.heat(S.heat);ui(rdt)
 R.info.reset();R.render(scene,cam)}
function ui(rdt){for(const c of ['red','gold','blue']){const A=chosen(),b=$(c);let u=0,w=false;for(const p of A){u=max(u,p.d[c]>0?p.d[c]/p.dur[c]:0);w=w||p.crash>0}b.style.setProperty('--u',u);b.classList.toggle('weak',w&&u===0)}for(const p of P)if(p.face)p.face.lastChild.style.width=p.hp/p.max*100+'%'}
function frame(t){requestAnimationFrame(frame);if(window.__hold)return;const rdt=min(.05,(t-last)/1000||.016);const raw=t-last;last=t;tick(rdt);fr++;ft+=raw
 // slow machine: first draw shadows every other frame, then fewer pixels, then a smaller shadow map
 if(low)R.shadowMap.needsUpdate=(odd=!odd)
 if(fr>=30){const ms=ft/fr;if(++win>1&&ms>21&&ms<300){if(!low){low=true;R.shadowMap.autoUpdate=false}else if(PR>1.05){PR=max(1,PR*.78);R.setPixelRatio(PR);size()}if(PR<1.5&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null;R.shadowMap.needsUpdate=true}}
  if(perf)$('perf').textContent=`${(1000/ms).toFixed(0)} fps  ${ms.toFixed(1)} ms\n${R.info.render.calls} calls  ${(R.info.render.triangles/1000).toFixed(0)}k tris\nscale ${PR.toFixed(2)}${low?' low':''}`;fr=ft=0}}
let low=false,odd=false,win=0
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size)
// ---------- fingers, mouse and keys
const v3=new T.Vector3(),ray=new T.Raycaster(),scr=(x,y,z)=>{v3.set(x,y,z).project(cam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight]}
function tapAt(px,py){
 if(!S.stage||S.card)return;S.taps++;const A=chosen();if(!A.length)return;let b=null,bd=40;for(const q of foes()){if(q.inCar)continue;for(const y of [.4,1.3,2.1]){const [x,Y]=scr(q.x,q.y+y,q.z),d=hyp(x-px,Y-py);if(d<bd){bd=d;b=q}}}
 if(b){for(const p of A)if(!p.forced&&!(p.down)){p.order={who:b};p.orderT=S.t;p.path=[];p.repath=0;p.foe=b}sound.play('tap');return}
 ray.setFromCamera(new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam);const o=ray.ray.origin,d=ray.ray.direction,tg=-o.y/d.y,gx=o.x+d.x*tg,gz=o.z+d.z*tg
 // things worth shooting, once there is something to shoot them with
 const heavy=A.some(p=>p.weapon!=='pistol');let ob=null,ot=tg,oy=0,oz=0;const box=(q,x0,x1,y1,z0,z1)=>{let a=0,e=ot;for(const [O,D,l,h] of [[o.x,d.x,x0,x1],[o.y,d.y,0,y1],[o.z,d.z,z0,z1]]){let p=(l-O)/D,r=(h-O)/D;if(p>r)[p,r]=[r,p];a=max(a,p);e=min(e,r)}if(a<e){ot=a;ob=q;oy=o.y+d.y*a;oz=o.z+d.z*a}}
 for(const c of city.cars)if(c.alive&&c!==S.ride2&&(heavy||c.boss))box(c,c.x-c.hw,c.x+c.hw,1.7,c.z-c.hd,c.z+c.hd);for(const p of city.props)if(p.alive&&p.k==='pump')box(p,p.x-.8,p.x+.8,2.6,p.z-.8,p.z+.8);for(const q of city.B)if(!q.down&&(q.cut<.5||!heavy))box(q,q.x0,q.x1,q.type==='station'?3.4:q.h,q.z0,q.z1)
 if(ob&&(!ob.bits||heavy)){for(const p of A)if(!p.forced&&!p.down&&(!ob.bits||p.weapon!=='pistol')){p.order={obj:ob,y:oy,z:oz};p.path=[];p.repath=0}sound.play('tap');S.tapObj=ob;return}
 let x=gx,z=gz;if(ob&&ob.bits){x=ob.side<0?ob.x1+1.2:ob.x0-1.2;z=clamp(oz,ob.z0,ob.z1)}
 if(S.stage==='sniper'&&S.snip&&!S.sniper.dead)z=max(z,-49.5);const F=[[0,0],[1.35,.2],[-1.35,.5],[.2,1.5]];const n=A.length;A.forEach((p,i)=>{if(p.forced||p.down)return;const f=n>1?F[i]:[0,0];go(p,x+f[0],z+f[1]);if(p.d.blue>0&&!foes().length)p.foe=null});S.tap={x,z,t:S.t};sound.play('tap')}
const pt=new Map();let g0=null
CV.addEventListener('pointerdown',e=>{CV.setPointerCapture?.(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()});if(pt.size===2){const [a,b]=[...pt.values()];g0={d:hyp(a.x-b.x,a.y-b.y),a:atan2(a.y-b.y,a.x-b.x),z:V.zoom,done:false};a.no=b.no=true}})
CV.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;if(pt.size===2&&g0){const [a,b]=[...pt.values()];V.zoom=clamp(g0.z*g0.d/max(20,hyp(a.x-b.x,a.y-b.y)),.7,1.7);const t=angTo(g0.a,atan2(a.y-b.y,a.x-b.x));if(!g0.done&&abs(t)>.5){V.azT+=t>0?-PI/2:PI/2;g0.done=true}}})
const lift=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);if(pt.size<2)g0=null;if(e.type==='pointerup'&&p&&!p.no&&hyp(p.x-p.x0,p.y-p.y0)<16&&performance.now()-p.t<600)tapAt(e.clientX,e.clientY)};CV.addEventListener('pointerup',lift);CV.addEventListener('pointercancel',lift)
CV.addEventListener('wheel',e=>{V.zoom=clamp(V.zoom*(1+Math.sign(e.deltaY)*.08),.7,1.7)},{passive:true});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('gesturestart',e=>e.preventDefault())
// a tap takes a dose; a hold shows what it would do, and lets go without taking it
const holdOn=c=>{const b=$(c);if(!b.classList.contains('show')||S.card)return;b.classList.add('down');b.t=performance.now();b.h=setTimeout(()=>{S.preview=c;S.used[c]||b.classList.add('pulse')},260)},holdOff=(c,ok)=>{const b=$(c);if(!b.classList.contains('down'))return;b.classList.remove('down');clearTimeout(b.h);const was=S.preview===c;S.preview=null;if(ok&&!was)take(c)}
for(const c of ['red','gold','blue']){const b=$(c);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture?.(e.pointerId);holdOn(c)});b.addEventListener('pointerup',()=>holdOff(c,true));b.addEventListener('pointercancel',()=>holdOff(c,false))}
const KEY={z:'red',x:'gold',c:'blue'};addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;if(k==='enter'||k===' '){if($('title').classList.contains('on'))begin();else if($('end').classList.contains('on'))$('again').click();return}if(KEY[k])holdOn(KEY[k]);if(k>='1'&&k<='4'&&agents().length>1)select(+k-1);if(k==='5')select(-1);if(k==='q')V.azT-=PI/2;if(k==='e')V.azT+=PI/2;if(k==='+'||k==='=')V.zoom=clamp(V.zoom*.9,.7,1.7);if(k==='-')V.zoom=clamp(V.zoom*1.1,.7,1.7)});addEventListener('keyup',e=>{const k=KEY[e.key.toLowerCase()];if(k)holdOff(k,true)})
$('bsound').onclick=()=>{sound.mute(sound.on);$('bsound').classList.toggle('off',!sound.on)};$('bblood').onclick=()=>{bloodOn=!bloodOn;blood.on=bloodOn;blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);try{localStorage.bf_blood=bloodOn?'1':'0'}catch(e){}}
blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);document.addEventListener('visibilitychange',()=>sound.pause(document.hidden))
function begin(){$('title').classList.remove('on');$('hud').style.visibility='';sound.start();S.start=S.t;enter('move');if(learned){for(const c of ['red','gold','blue'])show(c,false)}}
$('begin').onclick=begin
const LOOK=()=>{const p=P[0];p.x=.9;p.z=0;p.yaw=PI-.1}
size();loadPeople(window.MAN).then(()=>{const s=Q.get('stage');reset(ORDER.includes(s)?s:'move');if(!ORDER.includes(s)){S.stage='';hint('');S.goal=null;for(const c of ['red','gold','blue'])$(c).classList.remove('show');$('hud').style.visibility='hidden';$('title').classList.add('on')}else{V.intro=0;S.start=S.t;sound.start()}
 R.compile(scene,cam);tick(.016);$('wait').remove();requestAnimationFrame(frame);window.__ready=1}).catch(e=>{setTimeout(()=>{throw e})})
if(Q.has('dev'))window.BF={get S(){return S},get P(){return P},get city(){return city},get peds(){return peds},V,R,cam,tick,scr,agents,foes,take,reset,boom,fall,stationUp,scene,sun}
