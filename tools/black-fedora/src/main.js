// Black Fedora, test 6: walk the four of them through the city yourself. Tap the ground, tap a man, or press Panic. (In git: test 1 at 50d3f29, the planning version at d48f55d, 'choose, send, watch' at 3d9294e.)
import * as T from 'three'
import {reseed,SUN,paper,lin,clamp,lerp,ease,rnd,pick,angTo,dist,hyp,Marks,Ghosts,Blood} from './kit.js'
import {loadPeople,Rig,Guns,Crowd,Birds,SCALE} from './people.js'
import {City} from './city.js'
import {LOOK,rim} from './look.js'
import {createBoom} from './boom.js'
import {sound} from './sound.js'
const $=id=>document.getElementById(id),Q=new URLSearchParams(location.search),{sin,cos,min,max,abs,PI,atan2,hypot,floor}=Math
const COL={red:lin('#ff1f2a'),gold:lin('#ffb400'),blue:lin('#1f6bff'),white:[1,.97,.9],foe:lin('#ff2f5b'),grey:[.45,.4,.5]}
// ---------- picture
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});let PR=min(devicePixelRatio||1,2);R.setPixelRatio(PR);R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;document.body.prepend(R.domElement);const CV=R.domElement
R.toneMapping=T.CustomToneMapping;R.toneMappingExposure=1;R.info.autoReset=false;const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,1,600)
const PEACH=new T.Color('#f7c7ae');scene.fog=new T.Fog(PEACH,60,330)
{const c=document.createElement('canvas');c.width=4;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);[[0,'#7f8fd0'],[.3,'#c79fce'],[.5,'#f7a99b'],[.66,'#ffc98f'],[.78,'#ffe3b0'],[1,'#ffd9a6']].forEach(s=>g.addColorStop(...s));x.fillStyle=g;x.fillRect(0,0,4,256);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;scene.background=t}
const sun=new T.DirectionalLight('#ffd3a0',3.35);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target,new T.HemisphereLight('#b9c4ff','#d9b093',2.0))
const disc=new T.Mesh(new T.CircleGeometry(17,40),new T.MeshBasicMaterial({color:'#fff1c0',fog:false}));disc.position.set(30,33,215);disc.lookAt(0,5,0);scene.add(disc)
const boom=createBoom(scene,()=>0,paper,null),marks=new Marks(scene),ghosts=new Ghosts(scene),blood=new Blood(scene),guns=new Guns(scene),crowd=new Crowd(scene,110),birds=new Birds(scene)
const BT=boom.tools
// ---------- state
let city=null,P=[],peds=[],rockets=[],later=[],S={},bloodOn=true
try{bloodOn=localStorage.bf_blood!=='0'}catch(e){}
// what each man carries under the coat, and what comes out when he panics
const WEP={pistol:{range:10,dmg:26,rate:.75,spread:.04,snd:'pistol'},minigun:{range:17,dmg:11,rate:.07,spread:.085,snd:'mini'},rocket:{range:24,dmg:170,rate:2.2,spread:.03,snd:'rocket'}}
const BIG=['minigun','minigun','rocket','minigun'],HOT=7,CHARGE=15,STROLL=3.3,JOG=5
const after=(s,f)=>later.push({t:S.t+s,f})
const agents=()=>P.filter(p=>p.team===0&&!p.dead),foes=()=>P.filter(p=>p.team===1&&!p.dead&&!p.gone),chosen=()=>agents().filter(p=>S.sel<0||p.no===S.sel)
const enemy=p=>p.mad||p.boss&&S.alarm!==undefined
function person(o){const p={team:1,x:0,z:0,y:0,yaw:0,hp:60,max:60,weapon:'pistol',path:[],order:null,hot:0,crash:0,cd:rnd(.3,.9),crouch:0,aim:0,aimDir:new T.Vector3(0,0,1),speed:0,recoil:0,flash:0,down:0,up:-1,vx:0,vy:0,vz:0,lean:0,flat:0,sp:0,roll:0,think:rnd(.2),mode:'',modeT:0,cover:null,trail:0,dead:false,rest:false,spin:0,outT:-9,...o};p.rig=new Rig(scene,p.suit||(p.team?'white':'black'));P.push(p);return p}
// ---------- words and faces
let hintT=null;function hint(s,c='',hold=0){const h=$('hint');clearTimeout(hintT);if(!s){h.classList.remove('on');return}h.textContent=s;h.dataset.c=c;h.classList.add('on');if(hold)hintT=setTimeout(()=>h.classList.remove('on'),hold*1000)}
const NUM=[17,41,63,88],HAT='<svg viewBox="0 0 40 40"><path d="M3 20c6-3 9-3 9-4l2-9c1-3 4-2 6-1 2-1 5-2 6 1l2 9c0 1 3 1 9 4-5 4-29 4-34 0zM12 24h16l-1 6c-1 5-4 8-7 8s-6-3-7-8z"/></svg>'
const GUN={pistol:'<path d="M14 3h26v6H24l-2 6h-7l2-6h-3z"/>',minigun:'<path d="M3 4h14v8H3zM18 4h26v2H18zM18 7h26v2H18zM18 10h26v2H18z"/>',rocket:'<path d="M2 3l5 2h28V3l9 5-9 5v-2H7l-5 2z"/>'}
function faces(){const q=$('squad');q.innerHTML='';P.filter(p=>p.team===0).forEach(p=>{const b=document.createElement('button');b.className='face';b.setAttribute('aria-label','Agent '+NUM[p.no]);b.innerHTML=HAT+`<b>${NUM[p.no]}</b><svg class="gun" viewBox="0 0 46 16">${GUN[p.big]}</svg><i></i>`;q.append(b);p.face=b;b.onclick=()=>pickMan(p.no)})}
function pickMan(n){if(S.stage!=='go'||S.done)return;const p=P.find(p=>p.team===0&&p.no===n);if(p.dead)return;S.sel=S.sel===n?-1:n;sound.play('tap');hint(S.sel<0?'All of them':'Only '+NUM[n],'',1.2);V.px=V.pz=0;P.forEach(p=>p.face?.classList.toggle('dim',S.sel>=0&&p.no!==S.sel))}
// ---------- panic: everything they have, for a few seconds
function panic(){if(S.stage!=='go'||S.done||S.over||S.charge<1)return;const A=chosen();if(!A.length)return;if(S.ride)bail();S.used.panic=true;S.charge=0;S.hotT=S.t;sound.play('red');S.slow=max(S.slow,.25);S.heat=1;for(const p of A){p.hot=HOT;p.crash=0;p.weapon=p.big;p.cd=.1+p.no*.05;p.outT=S.t+HOT;p.pop=S.t;p.ride=null;BT.seed(p.x*7+S.t*9);BT.star(S.t,p.x,2.7,p.z,.55,.16,0xff2030)}noise(A[0].x,A[0].z,34)}
const mul=p=>p.hot>0?1.5:p.crash>0?.72:1,reach=p=>WEP[p.weapon].range*(p.hot>0?1.15:1)
// a shot is heard by whoever is near enough. Guards reach for their guns, he runs, policemen come to look
function noise(x,z,r){S.heat=1;for(const q of foes()){const d=hyp(q.x-x,q.z-z);if(q.boss){if(d<r&&S.alarm===undefined)alarm()}else if(!q.mad&&d<r){q.heard=true;after(.36+d*.03+rnd(.3),()=>mad(q))}}}
function mad(q){if(q.mad||q.dead)return;q.mad=true;q.ai=true;q.base=q.cop?4:4.4;q.path=[];q.mode='';q.think=rnd(.1,.4);if(q.cop&&!S.cops){S.cops=S.t;sound.play('siren')}}
function alarm(){if(S.alarm!==undefined)return;S.alarm=S.t;S.log.push('alarm');after(.4,()=>{const b=S.boss;if(b.dead)return;S.flee=true;b.path=[];b.base=M().run});for(const q of foes())if(!q.boss&&!q.cop)after(rnd(.3,1),()=>mad(q));S.next=S.t+13}
// ---------- damage
function splash(x,y,z,dx,dz,n,big){if(!blood.on)return;for(let i=0;i<n;i++){const v=rnd(2,big?9:6),a=atan2(dx,dz)+rnd(-.7,.7);BT.chip(S.t,x,y,z,sin(a)*v,rnd(1,big?8:5),cos(a)*v,rnd(3,6),rnd(.06,.15),.05,rnd(.06,.13),0,pick([0xb01020,0x8c0c1a,0xc8202c]),0,2)}
 for(let i=0;i<n/2;i++){const a=atan2(dx,dz)+rnd(-.5,.5),v=rnd(5,12);BT.streak(S.t,x,y,z,sin(a)*v,rnd(0,4),cos(a)*v,.28,.07,.8,0xd01525,9,1)}
 const d=rnd(.8,2.2);blood.add(S.t+.12,x+dx*d,z+dz*d,rnd(.35,.7)*(big?1.4:1),.15,atan2(dx,dz)+PI/2+PI/2,rnd(1.2,2))}
function hurt(p,dmg,dx,dz,force=0,up=0){
 if(p.dead||p.inCar)return;if(p.hot>0)dmg*=.65;p.hp-=dmg;p.flash=1;p.hitT=S.t;if(p.team===0){if(S.done&&p.hp<20)p.hp=20;S.hurt=min(1,S.hurt+dmg/60);S.heat=1;p.outT=max(p.outT,S.t+4)}else if(!p.boss)after(.2,()=>mad(p));else if(S.alarm===undefined)alarm()
 if(p.hp<=0)die(p,dx,dz,force,up);else if(force>4&&!p.boss)knock(p,dx,dz,force,up)}
function knock(p,dx,dz,f,up){p.down=1;p.flat=-PI/2;p.sp=rnd(20);p.up=-1;p.vx=dx*f;p.vz=dz*f;p.vy=max(up,2);p.y=max(p.y,.02);p.rest=false;p.downT=S.t;p.path=[];p.yaw=atan2(-dx,-dz)}
function die(p,dx,dz,force,up){
 p.dead=true;p.hp=0;S.kills+=p.team;const f=max(force,2.2);knock(p,dx,dz,f,max(up,rnd(1.5,3)));p.spin=force>5?rnd(5,10):rnd(1,2.5);p.hot=0;sound.play('hit');splash(p.x,p.y+1.3,p.z,dx,dz,force>5?14:9,true);p.face?.classList.add('dead');p.face?.classList.remove('sel')
 if(p.team===0){S.lost++;}
 if(p.boss)targetDead(p)}
function killPed(q,dx,dz,force,up){if(q.st==='dead')return;q.st='dead';S.civ++;q.vx=dx*force;q.vz=dz*force;q.vy=max(up,2);q.y=.1;q.spin=rnd(3,9);q.t0=S.t;splash(q.x,1.2,q.z,dx,dz,6,force>5);sound.play('scream')}
function scare(x,z,r){for(const q of peds)if(q.st!=='dead'&&hyp(q.x-x,q.z-z)<r&&q.st!=='gone'){if(q.st!=='run'){q.st='run';if(rnd()<.18)sound.play('scream',.7)}q.fx=x;q.fz=z;q.calm=S.t+9}}
function shards(b,q,n=5){const X=b.x+q.x*b.s,Z=b.z+q.z*b.s,out=b.side<0?1:-1,g=q.glass,c=g?0xbfe9f2:new T.Color(q.color).getHex();for(let i=0;i<n;i++){const s=g?rnd(.12,.38):rnd(.2,min(1.1,q.s*.45));BT.chip(S.t,X+out*.2,q.y+rnd(-.5,.5),Z+rnd(-.6,.6)*min(2,q.s),out*rnd(1,6),rnd(0,5),rnd(-3,3),rnd(5,8),s,g?.03:s*rnd(.3,.6),s*rnd(.5,1),0,c,0,2)}if(!g)BT.lobe(S.t,X+out*.3,q.y,Z,out*1.5,.3,0,rnd(.8,1.4),.3,rnd(.7,1.2),.3,3,0xe8d8cc)}
function hitBuilding(b,x,y,z,r,dmg,quiet){
 if(b.down)return 0;const lx=(x-b.x)*b.s,lz=(z-b.z)*b.s,P3=b.geo.attributes.position;let n=0,gl=0,lo=1e9,hi=-1;for(const q of b.bits){if(q.core||q.gone)continue;const dx=max(0,abs(q.x-lx)-.2),d=hypot(dx,q.y-y,(q.z-lz)*(q.s>6?.6:1));if(d>r+(q.s>6?.4:0))continue;q.hp-=dmg*(q.glass?3:1);if(q.hp>0)continue;q.gone=true;n++;if(q.glass)gl++;P3.array.fill(-50,q.f*3,(q.f+q.c)*3);for(let i=q.f*3;i<(q.f+q.c)*3;i++)P3.array[i]=i%3===1?-3:0;lo=min(lo,q.f);hi=max(hi,q.f+q.c);if(n<9)shards(b,q,n<4?5:3)}
 if(hi>0){P3.clearUpdateRanges();P3.addUpdateRange(lo*3,(hi-lo)*3);P3.needsUpdate=true}if(gl)sound.play('glass',min(1,.4+gl*.2));return n}
function hitCar(c,d){if(!c.alive)return;c.hp-=d;if(c.hp<35&&c.burn<0){c.burn=S.t}if(c.hp<=0)blowCar(c)}
function blowCar(c){if(!c.alive)return;c.alive=false;c.burn=S.t;S.cars++;if(S.ride===c){bail();for(const p of agents())if(dist(p,c)<4)hurt(p,45,(p.x-c.x)/3,(p.z-c.z)/3,6,5)}c.mobile=false;c.tr=0;city.char(c);boom.burst({kind:'vehicle',t:S.t,p:{x:c.x,y:.8,z:c.z},k:.62,seed:c.x*31+c.z,dir:null});c.vy=8.5;c.spin=rnd(-1,1)>0?3.4:-3.4;c.y=.05;c.v=0;sound.play('boom');blast(c.x,c.z,6,150,c);const b=S.boss;if(b&&!b.dead&&b.inCar===c){b.rig.root.visible=true;b.inCar=null;b.x=c.x;b.z=c.z;b.y=1;die(b,.5,.6,7,11)}city.stale=true}
function hitProp(p,d,dx=0,dz=0){if(!p.alive)return;p.hp-=d;if(p.hp>0)return;p.alive=false;city.place(p);city.stale=true
 if(p.k==='pump'){boom.burst({kind:'vehicle',t:S.t,p:{x:p.x,y:1,z:p.z},k:.55,seed:p.x*3+p.z,dir:null});sound.play('boom');blast(p.x,p.z,5,140,p);if(!S.fuel){S.fuel=S.t;after(.75,stationUp)}return}
 const c={lamp:[0xfff0dc,0xffd993],tree:[0x6fbf9c,0x7b5646],planter:[0xf3e2d3,0x6b4c43,0xff8f9e],kiosk:[0xffcf6b,0xe8503f],table:[0xfff7ea,0x2ba39b,0xe8503f],bench:[0xf58f7c],meter:[0x2ba39b],palm:[0x3f8f6c,0x57a878,0x94705f],police:[0xfbe6cf,0xdd4a3a,0x24958f],rope:[0xf5b233],bin:[0x24958f,0xffffff],post:[0xdd4a3a]}[p.k]||[0xfbe6cf],h={lamp:5,tree:4,planter:1,kiosk:2.4,table:.9,bench:.8,meter:1.2,palm:6,police:2,rope:.8,bin:.7,post:1}[p.k]||1;for(let i=0;i<12;i++)BT.chip(S.t,p.x+rnd(-.5,.5)*(p.hw||.5),rnd(.2,h),p.z+rnd(-.5,.5)*(p.hd||.5),dx*4+rnd(-3,3),rnd(1,6),dz*4+rnd(-3,3),rnd(6,9),rnd(.15,.6),rnd(.1,.35),rnd(.15,.5),0,pick(c),0,2);for(let i=0;i<4;i++)BT.lobe(S.t,p.x,rnd(.3,h*.6),p.z,rnd(-1.5,1.5),.5,rnd(-1.5,1.5),rnd(.8,1.5),.3,1,.4,3,0xe8d8cc);sound.play('hit')}
// everything within r of a blast
function blast(x,z,r,dmg,src){
 scare(x,z,30);noise(x,z,60);for(const p of P){if(p.inCar)continue;const d=dist(p,{x,z});if(d>r||p.y>5&&!p.dead)continue;const u=1-d/r,dx=(p.x-x)/(d||1),dz=(p.z-z)/(d||1);if(p.dead){if(p.rest)p.rest=false;p.vx+=dx*7*u;p.vz+=dz*7*u;p.vy=5+6*u;p.y=max(p.y,.05);p.spin=rnd(4,10)}else hurt(p,dmg*(.35+.65*u)*(p.team===0?.55:1),dx,dz,5+7*u,4+7*u)}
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
 const w=WEP[p.weapon],m=p.rig.muzzle,g=p.rig.gun;p.recoil=1;p.cd=w.rate*rnd(.9,1.15)*(p.team?p.cop?2.6:2.1:1);m.set(0,.05,p.weapon==='minigun'?1.35:p.weapon==='rocket'?1.2:.6).applyQuaternion(g.q).add(g.p)
 const ty=t.y??1.35,dx=t.x-p.x,dz=t.z-p.z,d=hyp(dx,dz)||1,spread=w.spread*(p.team?2.1:(p.hot>0?.8:1.15)*(p.speed>1?1.5:1)),a=atan2(dx,dz)+rnd(-1,1)*spread,ux=sin(a),uz=cos(a)
 boom.burst({kind:'muzzle',t:S.t,p:{x:m.x,y:m.y,z:m.z},k:p.weapon==='rocket'?.9:p.weapon==='minigun'?.42:.3,seed:S.t*91+p.x});sound.play(p.team&&p.weapon==='pistol'?'enemy':w.snd,p.team?.8:1);if(!p.team&&!S.shots){S.shots=1;S.first=S.t}scare(p.x,p.z,20);noise(p.x,p.z,p.weapon==='pistol'?30:48)
 if(p.weapon==='rocket'){const s=25,T0=hypot(d,ty-m.y)/s;rockets.push({x:m.x,y:m.y,z:m.z,vx:ux*s,vz:uz*s,vy:(ty-m.y)/T0,life:t.who||t.obj?d/s+.6:T0,t:0,own:p,aimAt:t});BT.lobe(S.t,p.x-ux,m.y,p.z-uz,-ux*5,.5,-uz*5,1,.3,1.1,.4,3,0xdccfc2);return}
 BT.chip(S.t,g.p.x,g.p.y,g.p.z,-uz*2+rnd(-.5,.5),rnd(2,4),ux*2+rnd(-.5,.5),4,.05,.05,.14,0,0xe8b23c,0,3)
 let L=d+(t.obj?3:14),hit=null;const low=t.who&&t.who.crouch>.5,r=city.ray(p.x,p.z,ux,uz,L,low?.6:1.35,1.7);L=r.t;hit=r.o?{o:r.o}:null
 const scan=(q,R)=>{const ex=q.x-p.x,ez=q.z-p.z,f=ex*ux+ez*uz;if(f<.4||f>L)return false;if(abs(ex*uz-ez*ux)>R)return false;L=f;return true}
 for(const q of P)if(!q.dead&&!q.gone&&q.team!==p.team&&!q.inCar&&q.y<2&&(q.crouch<.5||low&&t.who===q)&&scan(q,.5))hit={who:q};for(const q of peds)if(q.st!=='dead'&&q.st!=='gone'&&scan(q,p.team?.2:.36))hit={ped:q}
 const hx=p.x+ux*L,hz=p.z+uz*L,hy=hit?.o?.bits?rnd(.7,3):hit?.o?rnd(.3,min(1.2,hit.o.h)):1.3
 const D=hypot(hx-m.x,hy-m.y,hz-m.z)||1,v=85;BT.streak(S.t,m.x,m.y,m.z,(hx-m.x)/D*v,(hy-m.y)/D*v,(hz-m.z)/D*v,max(.03,D/v),.07,min(4,D*.5),p.team?0xff5a6e:0xfff0b0,0,0)
 // a man who has no idea you are there takes it far worse
 const q=hit?.who,calm=q&&q.team&&(q.boss?S.alarm===undefined||S.t-S.alarm<.02:!q.mad),dmg=w.dmg*(p.team?p.cop?.34:p.weapon==='pistol'?.75:.55:calm?q.boss?3:4:1)
 if(q)after(D/v,()=>{if(!q.boss||(S.leak=(S.leak||0)+1)%4===1)splash(q.x,q.y+1.35,q.z,ux,uz,q.boss?2:4);sound.play('hit',.7);hurt(q,dmg,ux,uz,p.weapon==='minigun'&&q.hp<=dmg?5:0,2.5)})
 else if(hit?.ped)after(D/v,()=>killPed(hit.ped,ux,uz,4,2.5));else if(hit?.o)after(D/v,()=>impact(hit.o,hx,hy,hz,ux,uz,dmg,p.weapon));else boom.burst({kind:'hit',t:S.t+D/v,p:{x:hx,y:0,z:hz},k:.2,seed:hx*7})}
const sees=(p,q)=>city.clear(p,q)
function turnTo(p,yaw,dt){const k=p.hot>0?16:9,d=angTo(p.yaw,yaw);p.yaw+=clamp(d,-k*dt,k*dt);return abs(d)<.16}
// ---------- the other side: pick a man, find cover, dive in, look up, fire
function brain(p,dt){
 p.think-=dt;p.modeT-=dt;const c=S.ride;if(c&&dist(p,c)<reach(p)*1.2&&sees(p,{x:c.x-(c.x-p.x)*.3,z:c.z-(c.z-p.z)*.3})){p.crouch=0;p.path=[];return {x:c.x,z:c.z,y:.8,t:{obj:c}}}
 if(p.think<=0){p.think=.35;let b=null,bs=1e9;for(const q of agents()){if(q.inCar)continue;const s=dist(p,q)+(sees(p,q)?0:9)+(q===p.foe?-3:0);if(s<bs){bs=s;b=q}}
  p.foe=b;const bad=p.cover&&(!p.cover.o.alive&&!p.cover.o.car||p.cover.o.burn>0||p.cover.o.mobile||b&&!shields(p.cover,b));if(b&&(!p.cover||bad)&&p.modeT<.5){const k=bs<34?findCover(p,b,agents()):null;if(k){p.cover=k;p.path=city.path(p,k);p.mode='run'}else if(!p.path.length&&dist(p,b)>reach(p)*.85)p.path=city.path(p,b).slice(0,2)}
  if(!b&&c&&!p.path.length&&dist(p,c)>12)p.path=city.path(p,c).slice(0,2)}
 const b=p.foe;if(!b){p.crouch=0;p.cover=null;p.mode='';return null}if(b.dead||b.inCar){p.foe=null;return null}
 if(p.mode==='run'){p.crouch=0;const e=p.path[p.path.length-1];if(p.path.length===1&&e&&hyp(e.x-p.x,e.z-p.z)<2.3&&!p.dive){p.dive=.42;sound.play('roll')}if(!p.path.length){p.mode='hide';p.modeT=rnd(.15,.5);p.dive=0}else return dist(p,b)<reach(p)&&sees(p,b)?b:null}
 if(p.mode==='hide'){p.crouch=1;if(p.modeT<=0){p.mode='peek';p.modeT=rnd(.8,1.6)}return null}
 if(p.mode==='peek'){p.crouch=0;if(p.modeT<=0&&p.cover){p.mode='hide';p.modeT=rnd(1,2.2)}}else if(p.cover){p.mode='hide';p.modeT=.3}
 return dist(p,b)<reach(p)*1.05&&sees(p,b)?b:(p.cover&&dist(p,b)>reach(p)&&p.modeT<.1?(p.cover=null,null):null)}
function shields(c,e){const o=c.o,dx=e.x-c.x,dz=e.z-c.z,l=hyp(dx,dz)||1;for(let i=1;i<9;i++){const x=c.x+dx/l*i*.3,z=c.z+dz/l*i*.3;if(abs(x-o.x)<o.hw&&abs(z-o.z)<o.hd)return true}return false}
function findCover(p,foe,en){let b=null,bs=1e9;const list=[...city.props.filter(q=>q.alive&&q.cover),...city.cars.filter(c=>c.alive&&!c.boss&&!c.mobile&&c.burn<0)];for(const o of list){if(abs(o.z-p.z)>20)continue;for(const [sx,sz] of [[1,0],[-1,0],[0,1],[0,-1]]){const c={o,x:o.x+sx*(o.hw+.62),z:o.z+sz*(o.hd+.62)};if(city.blocked(c.x,c.z)||!shields(c,foe))continue;const d=dist(p,c),e=dist(c,foe);if(d>17)continue;if(P.some(q=>q!==p&&!q.dead&&(q.cover&&hyp(q.cover.x-c.x,q.cover.z-c.z)<1||dist(q,c)<.9)))continue;let s=d*1.0+max(0,e-reach(p)*.9)*4+max(0,5-e)*4;for(const q of en)if(q!==foe&&!shields(c,q))s+=2.2;if(s<bs){bs=s;b=c}}}return b}
// ---------- a person, every frame
function step(p,dt){
 if(p.hot>0){p.hot-=dt;if(p.hot<=0){p.hot=0;p.crash=3;p.weapon='pistol';p.cd=.5;if(!S.crashT||S.t-S.crashT>1){S.crashT=S.t;sound.play('crash')}}}
 if(p.crash>0)p.crash-=dt;p.flash*=Math.exp(-dt*16);p.recoil*=Math.exp(-dt*18);p.cd-=dt;p.out=p.team===0?p.hot>0||S.t<p.outT:p.cop?!!p.mad:true
 if(p.inCar||p.gone)return
 // thrown, or lying where he fell
 if(p.down){p.speed=0;p.aim=0;if(!p.rest){p.vy-=15*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.lean=p.y>.12?p.lean-p.spin*dt:p.lean+angTo(p.lean,p.flat)*min(1,dt*13);const b=city.B.find(b=>!b.down&&p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1);const fy=b&&p.y>b.h-.8?b.h+.3:0;if(b&&!fy){p.x=b.side<0?b.x1+.4:b.x0-.4;p.vx*=-.3}
   if(p.y<=fy){p.y=fy;if(p.vy<-4&&!p.bounced){p.vy*=-.28;p.bounced=true;p.vx*=.5;p.vz*=.5}else{p.vy=0;const k=Math.exp(-dt*5);p.vx*=k;p.vz*=k;{const L=p.flat;p.lean=((p.lean+PI)%6.2832+6.2832)%6.2832-PI;p.lean+=angTo(p.lean,L)*min(1,dt*13)}if(abs(p.vx)+abs(p.vz)<.2&&abs(angTo(p.lean,p.flat))<.04){p.rest=true;p.lean=p.flat;p.bounced=false;if(p.dead&&fy===0)blood.add(S.t,p.x-sin(p.yaw)*1.2,p.z-cos(p.yaw)*1.2,rnd(.8,1.15),3)}}}}
  else if(!p.dead){if(p.up<0){if(S.t-p.downT>.9)p.up=.0}else{p.up+=dt*2.3*mul(p);p.lean+=angTo(p.lean,0)*min(1,dt*7);if(p.up>2.1){p.down=0;p.up=-1;p.y=0}}}
  return}
 let foe=null,face=null;const o=p.order
 if(p.ai)foe=brain(p,dt)
 else if(p.team===0){p.crouch=0
  if(o){const w=o.who,x=w||o.obj,gone=w?w.dead||w.gone||w.inCar:!o.obj.alive;if(gone){p.order=w?.inCar&&!w.dead?{obj:w.inCar}:null;p.path=[]}
   else{const d=dist(p,x),ok=d<reach(p)*.96&&sees(p,w||{x:x.x-(x.x-p.x)/d*2.2,z:x.z-(x.z-p.z)/d*2.2});if(ok)foe=w||{x:x.x,z:x.z,y:.8,t:{obj:x}};if(ok&&(d<reach(p)*(w&&!enemy(w)?.8:.6)||(x.speed||x.v||0)<.4)){p.path=[];p.repath=0}else{p.repath=(p.repath||0)-dt;if(p.repath<=0){p.repath=.6;p.path=city.path(p,x)}}}}
  // guns out: they defend themselves. In a panic they shoot at anything that is against them
  if(!foe&&p.out&&!p.ride){p.think-=dt;if(p.think<=0||p.foe&&(p.foe.dead||p.foe.inCar||p.foe.gone)){p.think=.2;p.foe=null;let bs=1e9;const r=reach(p);for(const q of foes()){if(!enemy(q)||q.inCar||!p.hot&&q.boss&&S.sel<0&&false)continue;const d=dist(p,q)-(q===p.foe?3:0);if(d<r&&d<bs&&sees(p,q)){bs=d;p.foe=q}}const c=S.boss.inCar;if(!p.foe&&c&&dist(p,c)<r)p.foe=c}if(p.foe)foe=p.foe.car?{x:p.foe.x,z:p.foe.z,y:.8,t:{obj:p.foe}}:p.foe}
  if(foe)p.outT=S.t+4.5}
 // walk
 let sp=0;if(p.path.length){const n=p.path[0],dx=n.x-p.x,dz=n.z-p.z,d=hyp(dx,dz);let v=(p.team?p.base||1.7:(p.out||p.ride?JOG:STROLL)*(1+(p.no-1.5)*.012))*mul(p)*(p.dive>0?1.7:1);p.stroll=p.team===0&&!p.out&&!p.ride;if(p.team===0&&p.path.length===1&&d<.8)v*=max(.45,d/.8);if(d<.10+v*dt){p.path.shift();sp=p.path.length?v:0}else{p.x+=dx/d*v*dt;p.z+=dz/d*v*dt;sp=v;face=atan2(dx,dz)}}
 if(p.dive>0){p.dive-=dt;p.lean=lerp(p.lean,p.dive>0?1.05:0,min(1,dt*16))}else p.lean*=Math.exp(-dt*14)
 p.speed=lerp(p.speed,sp,min(1,dt*12))
 // keep apart
 for(const q of P)if(q!==p&&!q.dead&&!q.inCar&&!q.down){const dx=p.x-q.x,dz=p.z-q.z,d=hyp(dx,dz);if(d<.8&&d>.001){const u=(.8-d)*.5*min(1,dt*10);const X=p.x+dx/d*u,Z=p.z+dz/d*u;if(!city.blocked(X,Z)){p.x=X;p.z=Z}}}
  // nobody walks through a car that has just pulled up
 for(const c of city.cars)if(c.mobile&&c.y<.5&&abs(c.x-p.x)<3&&abs(c.z-p.z)<3){const s=sin(c.ry),q=cos(c.ry),ex=p.x-c.x,ez=p.z-c.z,f=ex*s+ez*q,a=ex*q-ez*s;if(abs(f)<2.8&&abs(a)<1.35){const u=(1.35-abs(a))*(a<0?-1:1)*min(1,dt*12);p.x+=q*u;p.z-=s*u}}
 if(foe){const f=foe.t?foe:{x:foe.x,z:foe.z,who:foe},d=hyp(f.x-p.x,f.z-p.z)||1,ok=turnTo(p,atan2(f.x-p.x,f.z-p.z),dt);p.aim=1;p.aimDir.set((f.x-p.x)/d,((f.y??1.3)-(p.y+1.45))/d,(f.z-p.z)/d).normalize();if(ok&&p.cd<=0&&p.rig.aimW>.8){if(p.weapon!=='rocket'||d>5.5)shoot(p,{x:f.x,z:f.z,y:f.y,who:f.who,obj:f.t&&f.t.obj});else p.cd=.3}}
 else{p.aim=0;if(face!==null)turnTo(p,face,dt)}}
// ---------- orders
const SLOT=[[-.82,.78],[.86,.92],[-.74,-.9],[.80,-.76]]
function goTo(x,z,quiet){const A=chosen().filter(p=>!p.inCar);if(S.ride){S.ride.chase=null;S.ride.way=city.path(S.ride,{x,z},'car');S.ride.stuck=0}else if(A.length){
  const cx=A.reduce((n,p)=>n+p.x,0)/A.length,cz=A.reduce((n,p)=>n+p.z,0)/A.length,a=hyp(x-cx,z-cz)>.5?atan2(x-cx,z-cz):A[0].yaw,s=sin(a),c=cos(a),free=SLOT.slice(0,A.length===1?1:4),spot=city.free(x,z,city.cells,{x:cx,z:cz})
  for(const p of [...A].sort((p,q)=>((q.x-p.x)*s+(q.z-p.z)*c))){const u=(p.x-cx)*c-(p.z-cz)*s;let k=0;if(A.length>1)free.forEach((f,i)=>{if(f[1]*9+abs(f[0]-u)*-1>free[k][1]*9+abs(free[k][0]-u)*-1)k=i});const [f,g]=A.length>1?free.splice(k,1)[0]:[0,0];p.order=null;p.ride=null;p.repath=0;let q={x:spot.x+f*c+g*s,z:spot.z-f*s+g*c};if(!city.walkable(spot,q))q=spot;p.path=city.path(p,q)}}
 S.tap={x,z,t:S.t,c:COL.white};if(!quiet){sound.play('tap');S.used.walk=true}V.px=V.pz=0}
function attack(q){const o=q.car?{obj:q}:q.inCar?{obj:q.inCar}:{who:q};S.used.shoot=true;if(S.ride){if(S.ride.chase!==q)S.ride.at=S.t;S.ride.chase=q;S.ride.cT=0}for(const p of chosen())if(!p.inCar){p.order=o;p.repath=0;p.ride=null;p.path=[]}S.tap={x:q.x,z:q.z,t:S.t,c:COL.foe,q};sound.play('tap');V.px=V.pz=0}
function steal(c){if(S.ride===c)return bail();if(S.ride)bail();for(const p of agents()){p.order=null;p.ride=c;p.path=city.path(p,c)}S.tap={x:c.x,z:c.z,t:S.t,c:COL.gold,q:c};sound.play('tap');V.px=V.pz=0}
// ---------- the stolen car
function bail(){const c=S.ride;if(!c)return;S.ride=null;c.mobile=false;c.v=0;c.way=null;c.chase=null;city.box(c);city.stale=true;city.grid();let k=0;for(const p of agents())if(p.inCar===c){p.inCar=null;p.rig.root.visible=true;const s=k%2?1:-1,f=k>1?-.9:.5,q=city.free(c.x+cos(c.ry)*s*1.8+sin(c.ry)*f,c.z-sin(c.ry)*s*1.8+cos(c.ry)*f,city.cells,c);p.x=q.x;p.z=q.z;p.yaw=c.ry+s*PI/2;p.path=[];k++}for(const p of agents())p.ride=null;sound.play('door')}
function riding(dt){for(const p of agents())if(p.ride&&!p.inCar&&!p.down){const c=p.ride;if(!c.alive||c.burn>0||c.boss&&S.boss.inCar===c){p.ride=null;continue}c.tr=0;const ex=p.x-c.x,ez=p.z-c.z,s=sin(c.ry),q=cos(c.ry);if(max(abs(ex*s+ez*q)-2.6,abs(ex*q-ez*s)-1)<1.15){p.inCar=c;p.rig.root.visible=false;p.path=[];if(!S.ride){S.ride=c;c.mobile=true;c.v=0;c.hp=max(c.hp,170);c.way=null;city.stale=true;S.used.car=true;sound.play('door');sound.play('engine');hint('Tap where to drive','',2)}}else if(!p.path.length){p.path=city.path(p,{x:c.x,z:c.z});if(!p.path.length||dist(p,p.path[p.path.length-1])<.2)p.path=[{x:c.x,z:c.z}]}}
 const c=S.ride;if(!c)return;if(c.burn>0||!c.alive)return bail()
 if(c.chase){const q=c.chase,x=q.inCar||q;if(q.dead||q.gone||x.car&&!x.alive)c.chase=c.way=null;else if((c.cT-=dt)<=0){c.cT=.35;c.way=city.path(c,{x:x.x+sin(x.car?x.ry:x.yaw)*(x.speed||x.v||0)*.3,z:x.z+cos(x.car?x.ry:x.yaw)*(x.speed||x.v||0)*.3},'car');if(dist(c,x)<9)c.way=[{x:x.x,z:x.z}]}}
 // he is somewhere the car cannot go: out they get
 if(c.chase&&!c.chase.inCar&&abs(c.v||0)<1.2&&dist(c,c.chase)<26&&S.t-(c.at||0)>1){c.idle=(c.idle||0)+dt;if(c.idle>.9){const q=c.chase;c.idle=0;bail();return attack(q)}}else c.idle=0
 let want=0,turn=0;const r=c.way;if(r&&r.length){const n=r[0],dx=n.x-c.x,dz=n.z-c.z,d=hyp(dx,dz);if(d<(r.length>1?2.6:1.3)&&!c.chase)r.shift();else{const a=atan2(dx,dz),e=angTo(c.ry,a);if(abs(e)>2.2&&r.length===1&&d<10){want=-5;turn=-angTo(c.ry+PI,a)}else{turn=e;let left=d;for(let i=1;i<r.length;i++)left+=dist(r[i-1],r[i]);want=min(abs(e)>.9?4.5:abs(e)>.35?9:15,c.chase?15:3+left*1.1)}}}
 c.v=(c.v||0)+clamp(want-(c.v||0),-22*dt,9*dt);if(want===0&&abs(c.v)<.3)c.v=0;const k=clamp(abs(c.v)/3.6,0,1)*2.5;c.ry+=clamp(turn,-k*dt,k*dt)*(c.v<0?-1:1)*(c.v<0?-1:1);c.roll=clamp(turn*c.v*.012,-.08,.08)
 const s=sin(c.ry),q=cos(c.ry),nx=c.x+s*c.v*dt,nz=c.z+q*c.v*dt,W=city.wide,was=city.blocked(c.x,c.z,W);if(city.stale)city.grid()
 if(!was&&city.blocked(nx,nz,W)){if(abs(c.v)>8){sound.play('clang',.6);hitCar(c,12);S.slow=max(S.slow,.03)}const sx=!city.blocked(nx,c.z,W),sz=!city.blocked(c.x,nz,W);if(sx)c.x=nx;else if(sz)c.z=nz;c.v*=sx||sz?.8:-.25;c.stuck=(c.stuck||0)+dt;if(c.stuck>.5&&r&&r.length){c.stuck=0;const e=r[r.length-1];c.way=city.path(c,e,'car')}}else{c.x=nx;c.z=nz}
 for(const o of city.cars)if(o!==c&&o.mobile&&o.y<.5&&dist(o,c)<3.4){const l=dist(o,c)||1,h=abs(c.v)+(o.v||0);c.x+=(c.x-o.x)/l*(3.4-l)*.5;c.z+=(c.z-o.z)/l*(3.4-l)*.5;if(h>4&&S.t-(c.bang||-9)>.5){c.bang=S.t;sound.play('clang');hitCar(o,h*9);hitCar(c,h*2.2);if(o.boss)o.halt=S.t+1.1;c.v*=.3;S.slow=max(S.slow,.05)}}
 if(abs(c.v)>3){for(const o of city.props)if(o.alive&&!o.hw&&abs(o.x-c.x)<2.4&&abs(o.z-c.z)<2.4&&dist(o,c)<1.75){hitProp(o,999,s*c.v*.3,q*c.v*.3);c.v*=.86}for(const o of peds)if(o.st!=='dead'&&o.st!=='gone'&&hyp(o.x-c.x,o.z-c.z)<1.7)killPed(o,s*c.v>0?s:-s,q,7,5);for(const o of foes())if(!o.inCar&&!o.down&&dist(o,c)<1.95){if(S.t-(o.ram||-9)<.9)continue;o.ram=S.t;hurt(o,abs(c.v)*(o.boss?11:22),s,q,8,5);noise(c.x,c.z,30);c.v*=.7}
  for(const o of agents())if(!o.inCar&&!o.down&&dist(o,c)<1.7){o.x+=q*dt*6;o.z-=s*dt*6}if(abs(c.v)>7){scare(c.x,c.z,9);if(abs(turn)>.5&&rnd()<.4)BT.lobe(S.t,c.x-s*2.2,.2,c.z-q*2.2,0,.4,0,.7,.2,.7,.4,3,0xe8dce0)}}
 for(const p of agents())if(p.inCar===c){p.x=c.x;p.z=c.z;p.yaw=c.ry;p.speed=abs(c.v)}city.box(c);city.setCar(c)}
// other people's cars: up and down the second avenue, stopping for anybody in the road
function traffic(dt){for(const c of city.cars)if(c.tr&&c.alive){const d=c.tr;let v=S.alarm!==undefined?9:6.5;const look=(q,w=1.7)=>{const a=(q.z-c.z)*d;if(abs(q.x-c.x)<w&&a>0&&a<8.5)v=min(v,a<4.6?0:3)};for(const p of P)if(!p.inCar&&!p.gone&&!p.dead&&p.y<1)look(p);for(const q of peds)if(q.st!=='gone'&&q.st!=='dead')look(q,1.4);for(const o of city.cars)if(o!==c&&o.mobile)look(o,2);c.v=(c.v||0)+clamp(v-(c.v||0),-16*dt,5*dt);c.z+=c.v*d*dt;if(d<0?c.z<-187:c.z>4){if(abs(V.z-c.z)<44&&abs(V.x-c.x)<30)c.z-=c.v*d*dt;else c.z=d<0?4:-187}city.box(c);city.setCar(c)}}

// ---------- the crowd
function populate(){birds.reset();peds=[];for(let i=0;i<104;i++){const B=i>=54&&i<92,ox=B?-44:0,s=i%2?1:-1,q={ox,x:ox+s*rnd(5.5,7.6),z:B?rnd(-12,-184):i<8?rnd(-46,-76):rnd(-16,-180),fem:rnd()<.5,yaw:0,ph:rnd(6),v:rnd(1.1,1.7),dir:rnd()<.5?1:-1,st:'walk',y:0,roll:0,up:0,calm:0,vx:0,vy:0,vz:0,lane:0};q.lane=q.x;if(i>=92){q.z=-88+pick([-6,6])+rnd(-1,1);q.x=rnd(-66,38);q.cross=q.z}peds.push(q);crowd.dress(i,q.fem)}}
function walkers(dt){birds.step(dt,S.alarm!==undefined,(x,z)=>P.some(p=>!p.dead&&!p.inCar&&p.speed>1&&abs(p.x-x)<1.7&&abs(p.z-z)<1.7)||!!S.ride&&abs(S.ride.x-x)<4&&abs(S.ride.z-z)<4);crowd.begin();let j=-1;for(const q of peds){j++;let st=0;if(q.st==='gone')continue
  if(q.st==='dead'&&q.y<=0)st=.85;if(q.st==='walk'){st=.55;if(q.cross){q.x+=q.dir*q.v*dt;if(q.x>40)q.dir=-1;if(q.x<-68)q.dir=1;q.yaw=q.dir>0?PI/2:-PI/2}else{q.z+=q.dir*q.v*dt;if(q.z<-185)q.dir=1;if(q.z>-10)q.dir=-1;q.yaw=q.dir>0?0:PI;q.x+=(q.lane-q.x)*dt}q.ph+=dt*q.v*4.2;q.up=max(0,q.up-dt*2)}
  else if(q.st==='run'){st=1;const v=4.6+q.v,dx=q.cross?(q.x>q.fx?1:-1):0,dz=q.cross?0:q.z>q.fz?1:-1;q.x+=dx*v*dt+(dx?0:(q.lane-q.x)*dt*2);q.z+=dz*v*dt;q.yaw+=angTo(q.yaw,atan2(dx,dz))*min(1,dt*9);q.ph+=dt*17;q.up=min(1,q.up+dt*5);if(q.z<-187||q.z>-6||q.x>44||q.x<-70)q.st='gone';if(S.t>q.calm){q.st='walk';q.dir=dx||dz||1}}
  else if(q.st==='dead'){if(q.y>0||q.vy>0){q.vy-=15*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.roll+=q.spin*dt;for(const b of city.B)if(!b.down&&q.x>b.x0&&q.x<b.x1&&q.z>b.z0&&q.z<b.z1){q.x=b.side<0?b.x1+.3:b.x0-.3;q.vx=0}if(q.y<=0){q.y=0;q.vy=0;q.vx=q.vz=0;q.roll=PI/2;q.ph=.9;blood.add(S.t,q.x-cos(q.yaw)*1.25,q.z+sin(q.yaw)*1.25,rnd(.7,1.1),3)}}}
  if(abs(q.z-V.z)>42||abs(q.x-V.x)>28)continue;if(q.st!=='dead'){for(const o of city.props){if(!o.alive||abs(o.z-q.z)>2.4||abs(o.x-q.x)>2.4)continue;const hx=(o.hw||o.r)+.34,hz=(o.hd||o.r)+.34,ex=q.x-o.x,ez=q.z-o.z,ax=hx-abs(ex),az=hz-abs(ez);if(ax>0&&az>0){const u=min(1,dt*9);if(ax<az||q.lane&&!q.cross)q.x+=(ex<0?-1:1)*ax*u;else q.z+=(ez<0?-1:1)*az*u}}
   for(const o of peds)if(o!==q&&o.st!=='dead'&&o.st!=='gone'){const ex=q.x-o.x,ez=q.z-o.z;if(abs(ex)<.75&&abs(ez)<.75){const d=hypot(ex,ez)||.01;if(d<.75){const u=(.75-d)*.5*min(1,dt*6);q.x+=ex/d*u;q.z+=ez/d*u}}}}crowd.put(j,q.x,q.y+(q.st==='dead'&&q.y<=0?.16:0),q.z,q.yaw,q.st==='dead'?-q.roll:q.st==='run'?.14:0,0,q.ph,st,q.st==='dead'?.16:q.up,q.fem);}
 crowd.flush()}
// ---------- camera: it stays with the four of them, looks a little ahead, and opens up for a fight or a car
const V={x:0,z:0,W:9.5,az:.42,azT:.42,pitch:.76,zoom:1,d:40,intro:1,px:0,pz:0}
function camera(dt,rdt){
 const A=agents(),L=S.cine&&S.t<S.cine.until?S.cine:null;S.heat=max(0,S.heat-rdt/4.5);let x=V.x,z=V.z,W=9.5
 const as=cam.aspect,tall=as<1,ca=cos(V.az),sa=sin(V.az),sp=sin(V.pitch),b=S.boss
 if(L){x=L.who?L.who.x:L.x;z=L.who?L.who.z:L.z;W=L.W}
 else if(S.stage==='pick'){x=b.x;z=b.z;W=tall?11.5:20}
 else if(S.stage==='go'){
  const c=S.ride,M=chosen(),mx=tall?16:27,mn=c?(tall?15.5:26):tall?11.5:19,box=Q=>{let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of Q){const n=p.path&&p.path[0],l=n&&p.team===0&&p.speed>1?min(3.6,dist(p,n)):0,k=l?l/(dist(p,n)||1):0,X=p.x+(l?(n.x-p.x)*k:0),Z=p.z+(l?(n.z-p.z)*k:0),u=X*ca-Z*sa,v=X*sa+Z*ca;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}return {u:(u0+u1)/2,v:(v0+v1)/2,W:max((u1-u0+(tall?4.4:6))/(tall?.96:.74),((v1-v0)*sp+4.6)/(tall?.56:.66)*as)}}
  if(c){const l=clamp(c.v||0,0,14)*.55;x=c.x+sin(c.ry)*l;z=c.z+cos(c.ry)*l;W=mn+abs(c.v||0)*(tall?.12:.3)}
  else if(M.length){const mid={x:M.reduce((n,p)=>n+p.x,0)/M.length,z:M.reduce((n,p)=>n+p.z,0)/M.length},near=[...M].sort((p,q)=>dist(p,mid)-dist(q,mid)),Q=[near[0]];const fit=(p,m=mx)=>{if(box([...Q,p]).W<=m)Q.push(p)};near.slice(1).forEach(p=>fit(p));const T0=b.inCar||b;if(!b.dead&&!b.gone&&dist(T0,mid)<(tall?19:24))fit(T0,mx*1.1);for(const f of foes())if(f.mad&&!f.boss&&dist(f,mid)<16)fit(f);const B=box(Q);x=B.u*ca+B.v*sa;z=-B.u*sa+B.v*ca;W=clamp(B.W,mn,mx*1.1)}
  x+=V.px;z+=V.pz}
 // a sprung camera: no jolts when somebody joins or leaves the picture
 S.fly=max(0,(S.fly||0)-rdt)
 const spr=(q,to,t)=>{const o=2/t,e=1/(1+o*rdt+.48*o*o*rdt*rdt+.235*o*o*o*rdt**3),d=V[q]-to,m=((V['v'+q]||0)+o*d)*rdt;V['v'+q]=((V['v'+q]||0)-o*m)*e;V[q]=to+(d+m)*e},far=hypot(V.x-x,V.z-z)>34;if(far&&!L&&!S.fly&&V.intro<=0){V.x=x;V.z=z;V.vx=V.vz=0}const tt=L?.34:S.fly?1.0:S.ride?.3:S.stage==='pick'?.7:V.drag?.05:.55;spr('x',x,tt);spr('z',z,tt);spr('W',(W+(S.fly?6*min(1,S.fly):0))*(L?1:V.zoom),L?.42:1.3);V.az+=(V.azT-V.az)*(1-Math.exp(-rdt*7));V.pitch=lerp(V.pitch,L&&L.low?.60:S.stage==='pick'?.8:.80,1-Math.exp(-rdt*2.4))
 const asp=cam.aspect,tn=Math.tan(15*PI/180);V.d=max(V.W/(2*tn*asp),V.W*1.15/(2*tn));const c=cos(V.pitch),X=V.x+sin(V.az)*c*V.d,Y=sin(V.pitch)*V.d,Z=V.z+cos(V.az)*c*V.d
 // leave the bottom of a tall screen to the buttons
 const off=asp<1?V.d*tn*(L&&L.low?.34:S.stage==='pick'?.2:.09):V.d*tn*.05,ox=-sin(V.az)*0,lift=off/sin(V.pitch);const sx=sin(V.az)*lift*-1*-1,sz=cos(V.az)*lift*-1*-1
 cam.position.set(X-sx*-1,Y,Z-sz*-1);const tx=V.x-sx*-1,tz=V.z-sz*-1;cam.lookAt(tx,.6,tz)
 if(V.intro>0){// the opening shot looks the other way, into the sun, then swings round
  const u=ease(1-V.intro),a=lerp(PI-.20,V.az,u),r=lerp(9.5,V.d,ease(u*1.15)),h=lerp(1.15,Y,ease(u)),q=new T.Vector3(lerp(.3,tx,u)+sin(a)*r*lerp(1,c,u),h,lerp(0,tz,u)+cos(a)*r*lerp(1,c,u));cam.position.copy(q);cam.lookAt(lerp(.75,tx,u),lerp(asp<1?2.75:2.1,.6,u),lerp(0,tz,u));cam.fov=lerp(asp<1?48:34,30,u)}else cam.fov=30
 const s=boom.shake();if(s>.004){const t=performance.now()*.05,m=s*V.W*.028;cam.position.x+=sin(t*1.7)*m;cam.position.y+=sin(t*2.3+1)*m;cam.position.z+=sin(t*1.3+2)*m}
 cam.near=V.intro>0?.3:max(1,V.d-48);cam.far=V.intro>0?420:V.d+75;cam.updateProjectionMatrix();cam.updateMatrixWorld();scene.fog.near=V.intro>0?30:V.d+14;scene.fog.far=V.intro>0?330:V.d+120;paper.env.haze.value.set(V.intro>0?20:V.d+12,.004);disc.visible=V.intro>0
 // the sun follows, in whole shadow texels
 const need_=V.W*1.62,HS=[20,25,31,39,48];if(!V.half||need_>V.half||need_<V.half*.72)V.half=HS.find(h=>h>=need_*1.04)||48;const half=V.intro>0?34:V.half,q=half*2/sun.shadow.mapSize.x*4,cx=Math.round(V.x/q)*q,cz=Math.round((V.z-(V.intro>0?-14:V.W*.35))/q)*q;sun.target.position.set(cx,0,cz);sun.position.set(cx,0,cz).addScaledVector(SUN,90);const sc=sun.shadow.camera;if(sc.right!==half){sc.left=sc.bottom=-half;sc.right=sc.top=half;sc.near=10;sc.far=190;sc.updateProjectionMatrix()}
 // see through whatever stands in front of somebody who matters
 const eye=cam.position;for(const b of city.B){let hide=false;if(!b.down&&V.intro<=0){const look=(px,py,pz)=>{let a=0,e=1;for(const [o,t,l,h] of [[eye.x,px,b.x0-.9,b.x1+.9],[eye.y,py,0,b.top],[eye.z,pz,b.z0,b.z1]]){const d=t-o;if(abs(d)<1e-6){if(o<l||o>h)return false}else{let p=(l-o)/d,q=(h-o)/d;if(p>q)[p,q]=[q,p];a=max(a,p);e=min(e,q)}}return a<e};if(look(V.x,.8,V.z))hide=true;else for(const p of P)if(!p.inCar&&!p.gone&&(!p.dead||S.t-p.downT<2)&&abs(p.z-V.z)<36&&p.y<3&&look(p.x,p.y+.9,p.z)){hide=true;break}}
  if(hide)b.seen=S.real||0;hide=hide||(S.real||0)-(b.seen??-9)<.9;b.cut=clamp(b.cut+(hide?1:-1)*rdt*2.6);if(b.inn)b.inn.visible=b.cut>.02;b.mesh.material.userData.u.uCut.value=b.cut>0?lerp(b.top+.1,1.12,ease(b.cut)):99}
 S.real=(S.real||0)+rdt;city.near_(V.x,V.intro>0?18:V.z-4,V.intro>0?70:46,V.intro>0);subs();LOOK.uT.value+=rdt;R.getDrawingBufferSize(LOOK.uRes.value)}
const sv=new T.Vector3()
function subs(){{const b=S.boss,c=boom.keepClear.value,on=b&&!b.inCar&&!b.gone&&V.intro<=0&&abs(b.z-V.z)<30&&abs(b.x-V.x)<20;c.set(b?b.x:0,1.1,b?b.z:0,lerp(c.w,on?(S.done?1:.72):0,.12))}tags();const U=LOOK.uSub.value,a=cam.aspect,L=V.intro>0?[]:[...(S.boss&&!S.boss.inCar&&!S.boss.gone?[S.boss]:[]),...agents().filter(p=>!p.inCar),...foes().filter(p=>!p.boss&&abs(p.z-V.z)<20)];for(let i=0;i<7;i++){const p=L[i];if(!p){U[i].set(0,0,-1,0);continue}sv.set(p.x,p.y+1,p.z).applyMatrix4(cam.matrixWorldInverse);const z=-sv.z;sv.applyMatrix4(cam.projectionMatrix);U[i].set(sv.x*a,sv.y,z,1.9/(z*Math.tan(cam.fov*PI/360)))}}
// a number under each of our men, and a pointer to the target when he is out of the picture
const TAG=[0,1,2,3,4].map(i=>{const e=document.createElement('div');e.className='tag'+(i>3?' him':'');e.innerHTML='<i></i><b>'+(NUM[i]||'')+'</b>';$('hud').prepend(e);return e})
function tags(){const w=innerWidth,h=innerHeight,c0=S.ride||{x:V.x-V.px,z:V.z-V.pz};for(let i=0;i<5;i++){const e=TAG[i],p=i>3?S.boss:P.find(p=>p.team===0&&p.no===i);if(!p||p.dead||p.inCar&&i<4||S.stage!=='go'||S.done||S.card){e.style.opacity=0;continue}const o=p.inCar||p;sv.set(o.x,i>3?1:.1,o.z);const back=sv.clone().applyMatrix4(cam.matrixWorldInverse).z>-1;sv.project(cam);if(back){sv.x*=-1;sv.y*=-1}let X=(sv.x+1)/2*w,Y=(1-sv.y)/2*h+(i>3?0:15);const L=i>3?34:26,U=h>w?112:72,D=h-(h>w?206:40),out=X<8||X>w-8||Y<U-20||Y>D+14;if(i>3&&!out){e.style.opacity=0;continue}let a=0;if(out){const mx=w/2,my=h*.45,dx=X-mx,dy=Y-my,k=min(abs((dx>0?w-L-mx:mx-L)/(dx||1e-3)),abs((dy>0?D-my:my-U)/(dy||1e-3)),1);X=mx+dx*k;Y=my+dy*k;a=atan2(dy,dx)}if(i>3){const s=Math.round(dist(o,c0))+'m';if(e.lastChild.textContent!==s)e.lastChild.textContent=s}e.classList.toggle('out',out);e.style.opacity=1;e.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;e.firstChild.style.transform=`rotate(${a}rad)`}}
// ---------- the scanner: the whole map in the corner. Tap it and they walk there
const MAP=$('map'),mc=MAP.getContext('2d'),MX=-58,MZ=-6,MW=72,MH=186,MS=2.6;let mapBG=null;MAP.width=MW*MS;MAP.height=MH*MS
function mapBase(){city.grid();mapBG=document.createElement('canvas');mapBG.width=MAP.width;mapBG.height=MAP.height;const c=mapBG.getContext('2d');c.fillStyle='#8a7a90';c.fillRect(0,0,999,999);c.fillStyle='#352a44';const X=x=>(x-MX)*MS,Z=z=>(MZ-z)*-MS;for(const b of [...city.B,...city.solidB]){c.fillRect(X(b.x0),(MZ-b.z1)*MS,(b.x1-b.x0)*MS,(b.z1-b.z0)*MS)}}
function map(){if(S.stage!=='go')return;mc.drawImage(mapBG,0,0);const dot=(x,z,r,c)=>{mc.fillStyle=c;mc.beginPath();mc.arc((x-MX)*MS,(MZ-z)*MS,r*MS,0,7);mc.fill()};for(const c of city.cars)if(c.alive&&!c.boss)dot(c.x,c.z,1.1,'#ffd27a');for(const q of foes())if(!q.boss)dot(q.x,q.z,1.5,q.cop?'#4f8dff':'#ff8fa0');const b=S.boss,o=b.inCar||b;if(!b.dead&&!b.gone){const u=S.t*1.4%1;mc.strokeStyle=`rgba(255,47,91,${1-u})`;mc.lineWidth=1.6*MS;mc.beginPath();mc.arc((o.x-MX)*MS,(MZ-o.z)*MS,(4+u*9)*MS,0,7);mc.stroke();dot(o.x,o.z,4,'#ff2f5b')}for(const p of agents()){dot(p.x,p.z,2.9,'#16131c');dot(p.x,p.z,2,'#fff')}}
MAP.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(S.stage!=='go'||S.done||S.over)return;const r=MAP.getBoundingClientRect(),x=MX+(e.clientX-r.x)/r.width*MW,z=MZ-(e.clientY-r.y)/r.height*MH,b=S.boss,o=b.inCar||b;S.used.map=true;goTo(x,z);if(hyp(o.x-x,o.z-z)<7)S.tap.q=null})

// ---------- the four targets: where he is, who is with him, how he leaves
const EXIT=[[-9.4,-125.6],[-6.2,-122.6],[-2.4,-124.8],[-1.2,-132],[-.6,-150],[-.3,-168],[-.3,-190]]
const TARGET=[
 {name:'The Bookkeeper',say:'Buying a paper on the square. Two guards.',danger:1,hp:130,run:4.4,start:[0,-44,PI],beat:[[7.35,-102.4,-PI/2,14],[-1.2,-100.6,PI,7]],guards:[{beat:[[3.2,-101.2,0,8],[3.6,-113,0,5]]},{beat:[[-3.6,-105.6,1,6],[5.6,-95.4,PI/2,6]]}],cops:[[[-6.8,-80,0,6],[6.8,-80,0,6]]],car:[-10.2,-130,-.12,EXIT]},
 {name:'The Courier',say:'Second avenue. Fast on his feet.',danger:2,hp:420,eye:6,run:5.9,start:[0,-44,PI],beat:[[-50.6,-120.6,PI/2,8],[-49.4,-139,PI/2,6]],guards:[{beat:[[-48.8,-116.6,.6,6],[-38.6,-120,-PI/2,6]]},{tail:[-1.6,.8]}],cops:[[[-37.4,-80,0,6],[-51,-80,0,6]],[[-6.8,-92,0,5],[-38,-93,0,5]]],foot:{x:20,z:-88}},
 {name:'The Lawyer',say:'At the filling station. Two miniguns.',danger:3,hp:480,eye:7,run:4.7,start:[-44,-40,PI],beat:[[-10.2,-121.6,0,9],[-7.4,-134.4,PI/2,6]],guards:[{tail:[1.7,1],heavy:1},{tail:[-1.7,-1],heavy:1},{beat:[[-29,-127,-PI/2,7],[-29,-137.6,-PI/2,7]]},{beat:[[-4,-126.4,PI/2,6],[5.6,-135,-PI/2,6]]}],cops:[[[-51,-80,0,6],[-37,-80,0,6]],[[6.6,-93,0,6],[6.6,-138,0,6]]],car:[-10.2,-130,-.12,EXIT]},
 {name:'The Boss',say:'Lunch with six guards. Good luck.',danger:4,hp:1000,eye:8,run:4.6,start:[0,-44,PI],beat:[[-7.1,-101.5,PI/2,16],[-1.4,-114.2,PI,8]],guards:[{tail:[1.8,1.1],heavy:1},{tail:[-1.4,-1.3],heavy:1},{beat:[[5.2,-99.4,0,7],[6.2,-117,0,6]]},{beat:[[-6.7,-95.4,0,7],[4.4,-95.4,0,7]]},{beat:[[1.2,-126.2,0,8],[-7.1,-116,.6,6]]},{beat:[[-7.2,-109,PI/2,9],[2.2,-104.4,PI,5]]}],cops:[[[-6.8,-80,0,6],[6.8,-80,0,6]],[[-38,-93,0,5],[-10,-93,0,5]],[[6.8,-140,0,8],[-6.6,-143,0,5]]],car:[-10.2,-130,-.12,EXIT]}]
let who=0,dead=new Set();const M=()=>TARGET[who]
try{dead=new Set(JSON.parse(localStorage.bf_dead6||'[]'))}catch(e){}
who=max(0,TARGET.findIndex((_,i)=>!dead.has(i)))
const keep=()=>{try{localStorage.bf_dead6=JSON.stringify([...dead])}catch(e){}}
let learnt={};try{learnt=JSON.parse(localStorage.bf_learnt||'{}')}catch(e){}
function reset(){
 for(const p of P)p.rig.free();P=[];peds=[];rockets=[];later=[];if(city)city.free3();boom.clear();blood.clear();city=new City(scene);const m=M()
 S={t:(S.t||0)+20,stage:'pick',sel:-1,used:{},kills:0,civ:0,falls:0,cars:0,lost:0,heat:0,hurt:0,slow:0,fires:[],cine:null,log:[],charge:1,ride:null,shots:0};blood.on=bloodOn;V.px=V.pz=0
 const [sx,sz]=m.start;SLOT.forEach(([f,g],i)=>person({team:0,no:i,x:sx+f,z:sz-g,yaw:PI,hp:100,max:100,big:BIG[i]}))
 if(m.car){const [x,z,ry,route]=m.car,c=city.getaway;c.x=x;c.z=z;c.ry=ry;c.hp=240;city.box(c);city.setCar(c);c.plan=route}else{city.getaway.boss=false;city.getaway.hp=90}
 const b0=m.beat[0];S.boss=person({x:b0[0],z:b0[1],suit:'teal',boss:true,hp:m.hp,max:m.hp,base:1.7,yaw:b0[2],beat:m.beat,bi:0,bt:b0[3]})
 for(const g of m.guards){const q=g.beat?g.beat[0]:null,b=S.boss;person({x:q?q[0]:b.x+sin(b.yaw)*g.tail[0],z:q?q[1]:b.z+cos(b.yaw)*g.tail[0],yaw:q?q[2]:b.yaw,beat:g.beat,tail:g.tail,bi:0,bt:q?q[3]*.6:0,weapon:g.heavy?'minigun':'pistol',hp:g.heavy?90:60,max:60,base:1.6})}
 for(const c of m.cops)cop(c[0][0],c[0][1],c);populate();city.grid();mapBase()
 document.body.className='pick';hint('');faces();pickUI()}
const cop=(x,z,beat)=>person({x,z,yaw:beat?beat[0][2]:0,suit:'cop',cop:true,beat,bi:0,bt:beat?beat[0][3]:0,hp:45,max:45,base:1.5})
function pickUI(){const q=M();$('wname').textContent=q.name;$('wsay').textContent=q.say;$('wpips').innerHTML=TARGET.map((_,i)=>`<i class="${i<q.danger?'on':''}"></i>`).join('')+(dead.has(who)?'<em>Dead once already</em>':'')}
function aimFor(n){who=(n+TARGET.length)%TARGET.length;$('end').classList.remove('on');reset()}
$('prev').onclick=()=>{sound.play('tap');aimFor(who-1)};$('next').onclick=()=>{sound.play('tap');aimFor(who+1)};$('send').onclick=()=>{if(S.stage==='pick')launch()}
function launch(){S.stage='go';S.start=S.t;document.body.className='run';sound.play('show');S.fly=2.1;V.intro=0}
// ---------- the city goes about its day, until it doesn't
function beats(dt){const b=S.boss;for(const p of foes()){if(p.mad||p.boss&&S.flee||p.down||p.inCar)continue
  if(p.tail){if(b.inCar||b.dead)continue;const s=sin(b.yaw),c=cos(b.yaw),q=city.free(b.x+s*p.tail[0]+c*p.tail[1],b.z+c*p.tail[0]-s*p.tail[1],city.cells,p),d=dist(p,q);if(d>(p.path.length?.25:.9)){p.path=[q];p.base=clamp(d*1.6,1.2,2.9)}else{p.path=[];turnTo(p,b.yaw+(p.tail[0]<0?PI:0)*.8+sin(S.t*.8+p.tail[1])*.5,dt*.4)}}
  else if(p.beat&&!p.path.length){const q=p.beat[p.bi];if(dist(p,{x:q[0],z:q[1]})<1.1){turnTo(p,q[2]+sin(S.t*.7+p.z)*(p.boss?.15:.6),dt*.3);if((p.bt-=dt)<0){p.bi=(p.bi+1)%p.beat.length;p.bt=p.beat[p.bi][3];const n=p.beat[p.bi];p.path=city.path(p,{x:n[0],z:n[1]})}}else p.path=city.path(p,{x:q[0],z:q[1]})}}}
const CONE=.62,EYE=p=>p.cop?0:M().eye||5
function lose(why){if(S.done||S.over)return;S.over=S.t;S.why=why}
function mission(dt){
 beats(dt);if(S.stage!=='go')return
 const b=S.boss,A=agents(),t=S.t;S.charge=S.ride||A.some(p=>p.hot>0)?S.charge:min(1,S.charge+dt/CHARGE)
 riding(dt)
 // who has noticed. A guard who gets a long look at a black suit; a policeman who sees a gun
 S.eye=(S.eye||0)-dt;if(S.eye<=0){S.eye=.12;for(const p of A){let s=null;if(!p.inCar&&!p.down)for(const g of foes()){if(g.boss||g.mad||g.down)continue;const d=dist(g,p);if(p.out){if(d<22&&sees(g,p))mad(g)}else if(d<EYE(g)&&abs(angTo(g.yaw,atan2(p.x-g.x,p.z-g.z)))<CONE&&sees(g,p)){s=g;break}}p.seen=clamp((p.seen||0)+(s?.055:-.05));if(p.seen>.12&&!S.stare){S.stare=t;hint('He’s staring. Back off.','',2.2)}if(p.seen>=1){p.seen=0;mad(s||A[0]);alarm();hint('They know!','',1.6)}}if(A.some(p=>p.out&&!p.inCar))for(const p of A)if(p.out&&!p.inCar)scare(p.x,p.z,9)}
 // more police, for as long as the noise goes on
 if(S.alarm!==undefined&&t>S.next&&!S.done){S.next=t+15;if(foes().filter(q=>q.cop).length<3+who){const from=[[0,-14],[34,-88],[-44,-14],[0,-186],[-44,-186]].filter(e=>hyp(e[0]-V.x,e[1]-V.z)>34).sort((e,f)=>hyp(e[0]-V.x,e[1]-V.z)-hyp(f[0]-V.x,f[1]-V.z))[0];if(from){for(let i=0;i<2;i++)mad(cop(from[0]+i*1.4-.7,from[1]));sound.play('siren')}}}
 // him, running for his life
 if(!b.dead&&S.flee){const c=city.getaway;if(!b.inCar){if(!b.down){const car=M().car&&c.alive&&c.burn<0&&S.ride!==c&&!A.some(p=>p.ride===c&&dist(p,c)<4),key=car?'car':'foot';if(b.key!==key||!b.path.length){if(b.key===key&&dist(b,b.goal)<(car?1.6:1.5)){if(car){b.inCar=c;b.rig.root.visible=false;b.go=t+1.9;b.path=[];sound.play('door');for(const p of A)if(p.order?.who===b)p.order={obj:c}}else{b.gone=true;lose('foot')}}else{b.key=key;const g=M().foot||[[20,-88],[-44,-187],[0,-187]].map(([x,z])=>({x,z})).sort((p,q)=>dist(b,p)-dist(b,q)-(min(...A.map(a=>dist(a,p)))-min(...A.map(a=>dist(a,q)))))[0];b.path=city.path(b,car?{x:c.x,z:c.z}:g);b.goal=b.path[b.path.length-1]||g}}}}
  else{b.x=c.x;b.z=c.z;if(c.alive&&!c.route&&t>b.go){c.route=c.plan.slice();c.v=1;c.mobile=true;city.stale=true;sound.play('tyres');sound.play('engine')}if(c.alive&&c.route&&drive(c,dt))lose('car')}}
 if(!A.length&&!S.done)lose('dead')
 teach();if(!S.card&&(S.over&&t-S.over>1.6||S.done&&t-S.doneT>(S.fuel?7:2.1)))card(S.done)}
function drive(c,dt){const n=c.route[0];if(!n){c.v=0;return true}if(c.halt>S.t){c.v=0;return false}const dx=n[0]-c.x,dz=n[1]-c.z,d=hyp(dx,dz);c.v=min(c.v+5.5*dt,11);if(d<c.v*dt+.35)c.route.shift();const a=atan2(dx,dz);c.ry+=clamp(angTo(c.ry,a),-3.6*dt,3.6*dt);c.x+=dx/(d||1)*c.v*dt;c.z+=dz/(d||1)*c.v*dt;c.roll=clamp(angTo(c.ry,a)*.25,-.1,.1);if(c.v>4&&abs(angTo(c.ry,a))>.15)BT.lobe(S.t,c.x-sin(c.ry)*2.2,.2,c.z-cos(c.ry)*2.2,0,.4,0,.7,.2,.7,.4,3,0xe8dce0);for(const q of peds)if(q.st!=='dead'&&q.st!=='gone'&&hyp(q.x-c.x,q.z-c.z)<1.7&&c.v>5)killPed(q,sin(c.ry),cos(c.ry),9,6);for(const p of agents())if(!p.inCar&&!p.down&&dist(p,c)<1.9&&c.v>5)hurt(p,45,sin(c.ry),cos(c.ry),8,5);city.box(c);city.setCar(c);return false}
// each thing is said once, at the moment it helps
function teach(){if(S.done||S.over||S.fly)return;const say=(k,s,ok,done,c='')=>{if(learnt[k]||done){if(done&&!learnt[k]){learnt[k]=1;try{localStorage.bf_learnt=JSON.stringify(learnt)}catch(e){}if(S.say===k){S.say='';hint('')}}return false}if(!ok&&S.say===k&&k!=='walk'){S.say='';hint('');return false}if(!ok||S.say&&S.say!==k)return false;if(S.say!==k){S.say=k;S.sayT=S.t;hint(s,c)}else if(k==='car'&&S.t-S.sayT>4.5){learnt.car=1;S.say='';hint('');return false}return true}
 const b=S.boss,A=agents();if(!A.length)return;const near=min(...A.map(p=>dist(p,b))),T1=S.t-S.start
 if(say('walk','Tap the street. They walk.',T1>1.8,S.used.walk))return
 if(say('shoot','Tap him. They shoot.',near<14&&!b.inCar&&!b.gone,S.used.shoot,'red'))return
 if(say('panic','Trouble? Press Panic.',foes().filter(f=>f.mad).length>0&&S.t-(S.alarm??S.t)>1,S.used.panic,'red')){$('panic').classList.add('pulse');return}
 if(say('car','Tap a car to steal it.',S.used.walk&&!S.ride&&T1>9&&near>26&&city.cars.some(c=>c.alive&&!c.boss&&dist(c,A[0])<9),S.used.car))return}
function targetDead(p){if(S.over)return;S.done=true;document.body.classList.add('cine');S.doneT=S.t;hint('');S.slow=1.2;S.deep=true;S.cine={who:p,W:cam.aspect<1?6.4:12,until:S.t+60,fast:9,low:1};flash(.35);alarm()}
function card(win){S.card=true;hint('');document.body.classList.add('over');$('eh').textContent=win?'He’s dead.':S.why==='dead'?'All dead.':'He’s gone.'
 const T0=(win?S.doneT:S.over)-S.start,clean=win&&S.shots&&S.kills<2&&S.doneT-S.first<2,row=(a,b)=>`<dt>${a}</dt><dd>${b}</dd>`,tip=win?clean?'One clean hit. Nobody saw it coming.':'':S.why==='dead'?'Press Panic before they’re surrounded.':S.why==='car'?'Stop his car, or get between him and it.':'Too quick on foot. Steal a car and chase him.'
 $('es').innerHTML=row('Time',floor(T0/60)+':'+String(floor(T0%60)).padStart(2,'0'))+row('Agents lost',S.lost)+row('Bystanders hit',S.civ)+(tip?`<dt class="sum">${tip}</dt>`:'');S.win=win;if(win){dead.add(who);keep()}
 $('again').textContent=win?'Next target':'Try again';$('again').onclick=()=>{aimFor(win?who+1:who);if(!win)launch()};$('end').classList.add('on');try{window.kgEvent&&kgEvent(win?'win':'fail',M().name)}catch(e){}}
$('tomenu').onclick=()=>aimFor(who);$('bmenu').onclick=()=>{if(S.stage==='go'&&!S.card)aimFor(who)}
const rq=new T.Quaternion(),rv=new T.Vector3(),rp=new T.Vector3(),FZ=new T.Vector3(0,0,1)
// ---------- rings, lines, glows
function draw(dt){
 marks.begin(S.t);ghosts.begin();guns.begin();for(const r of rockets){rq.setFromUnitVectors(FZ,rv.set(r.vx,r.vy,r.vz).normalize());guns.put('shell',rp.set(r.x,r.y,r.z),rq,1.5)}
 // what holds everybody to the ground: a soft dark patch under each man and each car
 const SH=[.09,.05,.17];for(const p of P)if(!p.inCar&&!p.gone&&abs(p.z-V.z)<44&&abs(p.x-V.x)<30&&p.y<1)p.down||p.dead?marks.disc(p.x-sin(p.yaw)*.9,p.z-cos(p.yaw)*.9,1.05,SH,.42,.03):marks.disc(p.x,p.z,.62,SH,.62,.03);for(const q of peds)if(q.st!=='gone'&&abs(q.z-V.z)<42&&abs(q.x-V.x)<28&&q.y<.6)marks.disc(q.x,q.z,.52,SH,.55,.03);for(const c of city.cars)if(c.y<.4&&abs(c.z-V.z)<48&&abs(c.x-V.x)<32)marks.put(c.x,.045,c.z,c.ry,1.42,3.25,7,0,...SH,.72)
 for(const p of P){if(p.inCar)continue;const far=abs(p.z-V.z)>40||abs(p.x-V.x)>28||!!p.gone;if(!far&&!(p.dead&&p.rest&&p.still)){p.rig.update(dt,p);p.still=p.dead&&p.rest&&S.t-p.downT>2.5}p.rig.root.visible=!far;p.rig.close(V.intro>.75);if(far)continue
  if(!p.dead){if(p.out||!S.stage)guns.put(p.weapon,p.rig.gun.p,p.rig.gun.q,p.weapon==='pistol'?lerp(1.5,1,V.intro):1.25)}else if(p.rest)guns.put(p.weapon,{x:p.x+.8,y:.12,z:p.z+.3,isVector3:true},p.rig.gun.q)
  if(p.dead)continue;const h=p.rig.head
  if(p.team===0){const on=S.sel<0||S.sel===p.no,c=p.hot>0?COL.red:p.crash>0?COL.grey:COL.white,wob=p.crash>0?sin(S.t*22)*.07:0;if(!p.down&&S.stage)marks.ring(p.x+wob,p.z,.78,p.hot>0?.13:.075,c,on?.95:.3)
   if(p.hot>0){marks.arc(p.x,p.z,.98,p.hot/HOT,COL.red,1);if(!p.down){p.trail-=dt;p.tr||=[];if(p.trail<=0){p.trail=.035;p.tr.push([p.x,p.z,S.t]);if(p.tr.length>9)p.tr.shift()}for(const [x,z,t] of p.tr){const u=1-(S.t-t)/.34;if(u>0&&hyp(x-p.x,z-p.z)>.35)ghosts.put(x,1.2,z,.62,1.32,0,-.4,COL.red,.42*u)}}}
   if(S.t-(p.pop||-9)<.5){const u=(S.t-p.pop)/.5;marks.ring(p.x,p.z,.8+u*3.2,.35*(1-u),COL.red,1-u,.1)}
   if(p.seen>.04)marks.arc(p.x,p.z,1.15,p.seen,COL.foe,1);const e=p.path[p.path.length-1];if(e&&!p.order&&!p.ride&&S.stage==='go'&&hyp(e.x-p.x,e.z-p.z)>2.2)marks.disc(e.x,e.z,.26,COL.white,.8,.07)}
  else if(p.boss){const b=.10*sin(S.t*4.5);ghosts.put(h.x,h.y+1.0+b,h.z,.46,.46,2,14,COL.foe,1);marks.ring(p.x,p.z,1.02,.13,[.12,.05,.14],.5);marks.arc(p.x,p.z,1.02,max(.02,p.hp/p.max),COL.foe,1)}
  else if(p.mad)marks.ring(p.x,p.z,.62,.08,p.cop?COL.blue:COL.foe,.95)
  else if(!p.cop&&S.stage==='go'&&!p.down){const n=min(99,...agents().filter(a=>!a.inCar).map(a=>dist(a,p))),u=clamp((14-n)/4);if(u>0)marks.put(p.x,.05,p.z,p.yaw,EYE(p),EYE(p),6,CONE,1,.14,.24,.34*u)}}
 const T1=S.tap;if(T1&&S.t-T1.t<.5&&S.stage==='go'){const u=(S.t-T1.t)/.5,q=T1.q||T1;marks.ring(q.x,q.z,.3+u*(T1.q?1.9:.9),.14*(1-u)+.03,T1.c,1-u)}
 if(S.stage==='go')for(const p of agents()){const o=p.order;if(o){const q=o.who||o.obj;marks.ring(q.x,q.z,o.obj?2.6:1.32,.09,COL.foe,.9,.09,true);break}}
 if(S.ride){const c=S.ride;marks.ring(c.x,c.z,2.9,.10,COL.white,.8);const e=c.way&&c.way[c.way.length-1];if(e)marks.gem(e.x,e.z,.45,COL.white,.8)}
 marks.end();ghosts.end();guns.end()}
// ---------- one step of the world
function sim(dt){
 S.t+=dt;boom.begin(S.t,cam,{d:V.d,x:-V.z,y:-V.x});blood.time.value=S.t
 for(let i=later.length-1;i>=0;i--)if(later[i].t<=S.t){const f=later.splice(i,1)[0].f;f()}
 if(S.stage){mission(dt);traffic(dt)}for(const p of P)step(p,dt)
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.t+=dt;const l=hyp(r.vx,r.vz)*dt,ux=r.vx*dt/l,uz=r.vz*dt/l;let end=r.t>=r.life,o=null;const h=city.ray(r.x,r.z,ux,uz,l+.2,min(r.y,1.9),0);if(h.o&&!(r.t<.12&&h.o.h<2)){end=true;o=h.o;r.x+=ux*h.t;r.z+=uz*h.t}else{r.x+=r.vx*dt;r.z+=r.vz*dt;r.y+=r.vy*dt}for(const q of P)if(!q.dead&&q.team!==r.own.team&&!q.inCar&&abs(q.y+1-r.y)<2&&dist(q,r)<1)end=true
  BT.star(S.t,r.x-ux*.42,r.y,r.z-uz*.42,.42,.05,0xffb040,.3);BT.lobe(S.t,r.x-ux*.5,r.y,r.z-uz*.5,rnd(-.3,.3),.3,rnd(-.3,.3),rnd(.45,.75),.10,rnd(.20,.34),.3,3,0xbfaeae,.12);if(end){rockets.splice(i,1);burst(r.x,max(.3,r.y),r.z,o)}}
 for(const c of city.cars){if(c.y>0||c.vy>0){c.vy-=13*dt;c.y+=c.vy*dt;c.roll+=c.spin*dt;if(c.y<=0){c.y=0;c.vy=0;c.roll=Math.round(c.roll/PI)*PI*0+(abs(c.roll)>1.6?PI:0);if(c.roll>3)c.y=0;c.pitch=.05;sound.play('clang',.7);BT.skirt(S.t,c.x,c.z,8,1.5,4,.7,1)}city.setCar(c);if(c.roll>3&&c.y===0){c.mesh.position.y=1.5}}if(c.burn>0)boom.fire(c.x,.7,c.z,c.alive?.3:.62,S.t-c.burn,c.alive?99:30,abs(c.z*3|0));if(c.alive&&c.burn>0&&S.t-c.burn>2.6)hitCar(c,99)}
 for(const b of city.B){if(b.pile)b.pile.scale.y=clamp((S.t-b.pileT-.5)/1.3,.01,1);if(b.fires&&!b.down)for(const f of b.fires.slice(-3))boom.fire(f[0],f[1],f[2],.38,S.t-f[3],16,f[4])}
 for(const f of S.fires)if(S.t>f[3])boom.fire(f[0],f[1],f[2],f[4],S.t-f[3],f[5],f[6])
 walkers(dt);boom.end()}
let last=0,acc=0,fr=0,ft=0,_=0;const perf=Q.has('perf');if(perf)$('perf').style.display='block'
function tick(rdt){// one picture
 if(V.intro>0&&S.stage)V.intro=max(0,V.intro-rdt/1.7)
 let k=1;if(S.slow>0){S.slow-=rdt;k=S.deep?.22:.35;if(S.slow<=0)S.deep=false}let dt=rdt*k;const n=max(1,Math.ceil(dt/.034));S.k=k;for(let i=0;i<n;i++)sim(dt/n);camera(dt,rdt);draw(dt)
 fl=max(0,fl-rdt*2.4);$('flash').style.opacity=fl;S.hurt=max(0,S.hurt-rdt*1.4);$('hurt').style.opacity=S.hurt*.8;sound.heat(S.heat);ui(rdt)
 R.info.reset();R.render(scene,cam)}
let mapT=0;function ui(rdt){const b=$('panic'),h=max(0,...agents().map(p=>p.hot));b.style.setProperty('--u',h>0?h/HOT:S.charge||0);b.classList.toggle('hot',h>0);b.classList.toggle('weak',h<=0&&S.charge<1);if(S.charge<1)b.classList.remove('pulse');if((mapT-=rdt)<0){mapT=.12;map()}for(const p of P)if(p.face){const u=max(0,p.hp/p.max),e=p.face.lastChild;e.style.width=u*100+'%';e.style.background=u>.6?'#1fa35c':u>.3?'#f0a51e':'#e8262c'}}
function frame(t){requestAnimationFrame(frame);if(window.__hold)return;const rdt=min(.05,(t-last)/1000||.016);const raw=t-last;last=t;tick(rdt);fr++;ft+=raw
 // slow machine: first draw shadows every other frame, then fewer pixels, then a smaller shadow map
 if(low)R.shadowMap.needsUpdate=(odd=!odd)
 if(fr>=30){const ms=ft/fr;if(++win>1&&ms>21&&ms<300){if(!low){low=true;R.shadowMap.autoUpdate=false}else if(PR>1.05){PR=max(1,PR*.78);R.setPixelRatio(PR);size()}if(PR<1.5&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null;R.shadowMap.needsUpdate=true}}
  if(perf)$('perf').textContent=`${(1000/ms).toFixed(0)} fps  ${ms.toFixed(1)} ms\n${R.info.render.calls} calls  ${(R.info.render.triangles/1000).toFixed(0)}k tris\nscale ${PR.toFixed(2)}${low?' low':''}`;fr=ft=0}}
let low=false,odd=false,win=0
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size)
// ---------- fingers, mouse and keys. A tap is an order; hold and they keep walking to your finger; a quick drag looks around
const v3=new T.Vector3(),ray=new T.Raycaster(),flat=new T.Plane(new T.Vector3(0,1,0),0),scr=(x,y,z)=>{v3.set(x,y,z).project(cam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight]}
const floorAt=(px,py)=>{ray.setFromCamera(new T.Vector2(px/innerWidth*2-1,1-py/innerHeight*2),cam);return ray.ray.intersectPlane(flat,new T.Vector3())}
function tapAt(px,py){if(S.stage!=='go'||S.done||S.over||S.fly>1.2)return
 let b=null,bs=1;const test=(q,y,r,w=1)=>{const [X,Y]=scr(q.x,y,q.z),d=hyp(X-px,Y-py)/r*w;if(d<bs){bs=d;b=q}},ppm=innerWidth/V.W;for(const q of foes())if(!q.inCar)test(q,(q.y||0)+1.1,max(30,ppm*1.05),q.boss?.7:q.mad?.85:1.25)
 if(!b){const g=floorAt(px,py);for(const c of city.cars)if(c.alive&&c.y<.5){const [X,Y]=scr(c.x,.6,c.z),d=hyp(X-px,Y-py)/max(34,ppm*1.7);if(d<bs){bs=d;b=c}}}
 if(b?.car){if(b.boss&&S.boss.inCar===b)return attack(b);if(S.ride&&S.ride!==b)b=null;else return steal(b)}
 if(b)return attack(b);const g=floorAt(px,py);if(g)goTo(clamp(g.x,-52,22),clamp(g.z,-187,-10))}
const pt=new Map();let g0=null
CV.addEventListener('pointerdown',e=>{CV.setPointerCapture?.(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()});if(pt.size===2){const [a,b]=[...pt.values()];g0={d:hyp(a.x-b.x,a.y-b.y),a:atan2(a.y-b.y,a.x-b.x),z:V.zoom,done:false};a.no=b.no=true;a.m=b.m=''}})
CV.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const ox=p.x,oy=p.y;p.x=e.clientX;p.y=e.clientY;if(pt.size===2&&g0){const [a,b]=[...pt.values()];V.zoom=clamp(g0.z*g0.d/max(20,hyp(a.x-b.x,a.y-b.y)),.7,1.7);const t=angTo(g0.a,atan2(a.y-b.y,a.x-b.x));if(!g0.done&&abs(t)>.5){V.azT+=t>0?-PI/2:PI/2;g0.done=true}return}
 if(S.stage!=='go'||p.no)return;if(!p.m&&hyp(p.x-p.x0,p.y-p.y0)>14)p.m='look';if(p.m==='look'){V.drag=true;const a=floorAt(ox,oy),b=floorAt(p.x,p.y);if(a&&b){V.px=clamp(V.px+a.x-b.x,-70,70);V.pz=clamp(V.pz+a.z-b.z,-150,150)}}})
const lift=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);V.drag=false;if(pt.size<2)g0=null;if(e.type==='pointerup'&&p&&!p.no){if(S.stage==='pick'&&abs(p.x-p.x0)>50){sound.play('tap');aimFor(who+(p.x<p.x0?1:-1))}else if(!p.m)tapAt(p.x,p.y)}};CV.addEventListener('pointerup',lift);CV.addEventListener('pointercancel',lift)
setInterval(()=>{if(S.stage!=='go'||S.done||pt.size!==1||window.__hold)return;const p=[...pt.values()][0];if(p.no||p.m==='look'||performance.now()-p.t<320)return;const g=floorAt(p.x,p.y);if(g){if(p.m!=='walk'&&!S.ride){let hit=false;for(const q of foes()){const [X,Y]=scr(q.x,1.1,q.z);if(hyp(X-p.x,Y-p.y)<34)hit=true}if(hit)return}p.m='walk';goTo(clamp(g.x,-52,22),clamp(g.z,-187,-10),true);S.used.walk=true}},260)
CV.addEventListener('wheel',e=>{V.zoom=clamp(V.zoom*(1+Math.sign(e.deltaY)*.08),.7,1.7)},{passive:true});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('gesturestart',e=>e.preventDefault())
$('panic').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();$('panic').classList.add('down');panic()});for(const k of ['pointerup','pointercancel','pointerleave'])$('panic').addEventListener(k,()=>$('panic').classList.remove('down'))
addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;if(k===' '&&S.stage==='go'&&!S.card){e.preventDefault();return panic()}if(k==='enter'||k===' '){e.preventDefault();if($('title').classList.contains('on'))begin();else if($('end').classList.contains('on'))$('again').click();else $('send').click();return}if(S.stage==='pick'&&/^arrow(left|right)$/.test(k)){aimFor(who+(k==='arrowright'?1:-1));return}if(/^[1-4]$/.test(k))pickMan(+k-1);if(k==='q')V.azT-=PI/2;if(k==='e')V.azT+=PI/2;if(k==='+'||k==='=')V.zoom=clamp(V.zoom*.9,.7,1.7);if(k==='-')V.zoom=clamp(V.zoom*1.1,.7,1.7)})
$('bsound').onclick=()=>{sound.mute(sound.on);$('bsound').classList.toggle('off',!sound.on)};$('bblood').onclick=()=>{bloodOn=!bloodOn;blood.on=bloodOn;blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);try{localStorage.bf_blood=bloodOn?'1':'0'}catch(e){}}
blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);document.addEventListener('visibilitychange',()=>sound.pause(document.hidden))
function begin(){$('title').classList.remove('on');sound.start();aimFor(who)}
$('begin').onclick=begin
size();loadPeople(window.MAN).then(()=>{aimFor(who);if(Q.has('plan')){V.intro=0;V.x=S.boss.x;V.z=S.boss.z}else{S.stage='';hint('');document.body.className='';$('title').classList.add('on');const p=P[0];p.x=0;p.z=0;p.yaw=PI+.42;p.crouch=0}
 R.compile(scene,cam);tick(.016);$('wait').remove();requestAnimationFrame(frame);window.__ready=1}).catch(e=>{setTimeout(()=>{throw e})})
if(Q.has('dev'))window.BF={scene,get S(){return S},get P(){return P},get city(){return city},get who(){return who},get peds(){return peds},cam,learnt,TARGET,V,R,tick,scr,agents,foes,panic,reset,launch,aimFor,goTo,attack,steal,bail,tapAt,WEP,sound,reseed}
