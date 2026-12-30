// Black Fedora, test 4: choose the target, send them, watch. They decide how. (In git: test 1 at 50d3f29, the planning version at d48f55d.)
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
const boom=createBoom(scene,()=>0,paper,null),marks=new Marks(scene),ghosts=new Ghosts(scene),blood=new Blood(scene),guns=new Guns(scene),crowd=new Crowd(scene,64),birds=new Birds(scene)
const BT=boom.tools
// ---------- state
let city=null,P=[],peds=[],rockets=[],later=[],S={},bloodOn=true
try{bloodOn=localStorage.bf_blood!=='0'}catch(e){}
const WEP={pistol:{range:9,dmg:36,rate:.42,spread:.035,snd:'pistol'},minigun:{range:20,dmg:15,rate:.065,spread:.085,snd:'mini'},rocket:{range:27,dmg:170,rate:2.8,spread:.035,snd:'rocket'},rifle:{range:46,dmg:60,rate:2,spread:0,snd:'rifle'}}
const DULL={rate:2,spread:2.6,foe:.62}
const after=(s,f)=>later.push({t:S.t+s,f})
const agents=()=>P.filter(p=>p.team===0&&!p.dead),foes=()=>P.filter(p=>p.team===1&&!p.dead),chosen=()=>agents().filter(p=>S.sel<0||p.no===S.sel)
function person(o){const p={team:1,x:0,z:0,y:0,yaw:0,hp:60,max:60,weapon:'pistol',path:[],order:null,d:{red:0,gold:0,blue:0},dur:{red:10,gold:10,blue:10},last:{red:-99,gold:-99,blue:-99},crash:0,cd:rnd(.3,.9),crouch:0,aim:0,aimDir:new T.Vector3(0,0,1),speed:0,recoil:0,flash:0,down:0,up:-1,vx:0,vy:0,vz:0,lean:0,flat:0,sp:0,roll:0,think:rnd(.2),mode:'',modeT:0,cover:null,trail:0,dead:false,rest:false,spin:0,...o};p.rig=new Rig(scene,p.suit||(p.team?'white':'black'));P.push(p);return p}
// ---------- hints and buttons. Five words at most
let hintT=null;function hint(s,c='',hold=0){const h=$('hint');clearTimeout(hintT);if(!s){h.classList.remove('on');return}h.textContent=s;h.dataset.c=c;h.classList.add('on');if(hold)hintT=setTimeout(()=>h.classList.remove('on'),hold*1000)}
function show(c,pulse=true){const b=$(c);if(!b.classList.contains('show')){b.classList.add('show');sound.play('show')}if(pulse)setTimeout(()=>{if(!S.used[c])b.classList.add('pulse')},450)}
const NUM=[17,41,63,88],HAT='<svg viewBox="0 0 40 40"><path d="M3 20c6-3 9-3 9-4l2-9c1-3 4-2 6-1 2-1 5-2 6 1l2 9c0 1 3 1 9 4-5 4-29 4-34 0zM12 24h16l-1 6c-1 5-4 8-7 8s-6-3-7-8z"/></svg>'
const GUN={pistol:'<path d="M14 3h26v6H24l-2 6h-7l2-6h-3z"/>',minigun:'<path d="M3 4h14v8H3zM18 4h26v2H18zM18 7h26v2H18zM18 10h26v2H18z"/>',rifle:'<path d="M1 7l12-2h31v3H26l-1 2h-7l-3 3-14 1zM19 1h10v3H19z"/>',rocket:'<path d="M2 3l5 2h28V3l9 5-9 5v-2H7l-5 2z"/>'}
function faces(){const q=$('squad');q.innerHTML='';P.filter(p=>p.team===0).forEach(p=>{const b=document.createElement('div');b.className='face';b.innerHTML=HAT+`<b>${NUM[p.no]}</b><svg class="gun" viewBox="0 0 46 16">${GUN[p.weapon]}</svg><i></i>`;q.append(b);p.face=b})}
// ---------- doses
function take(c,men,free){
 if(S.freeze){S.freeze=false;taught.add(c);keep();coach()}const list=men||chosen().filter(p=>p.sent!==false);if(!list.length)return;S.used[c]=true;$(c).classList.remove('pulse')
 for(const p of list){const again=S.t-p.last[c]<24&&!free;if(!p.team)for(const k of ['red','gold','blue'])if(k!==c)p.d[k]=0;p.dur[c]=(p.team?7:8)*(again?.6:1);p.d[c]=p.dur[c];p.last[c]=S.t;p.crash=0;p.pop=S.t;p.popC=c;p.owe=again?1.6:1;BT.seed(p.x*7+S.t*9);BT.star(S.t,p.x,2.7,p.z,.55,.16,c==='red'?0xff2030:c==='gold'?0xffc020:0x3a80ff);if(c==='blue'){p.mode='';p.think=0;p.path=[];p.cover=null}}
 if(!men){S.doseT=S.t;sound.play(c);S.slow=max(S.slow,.18);}}
const mul=p=>(p.d.red>0?2:p.d.gold>0&&!p.team?.5:1)*(p.crash>0?.55:1),reach=p=>WEP[p.weapon].range*(p.d.gold>0?2.3:1)*(p.crash>0?.8:1)
// ---------- damage
function splash(x,y,z,dx,dz,n,big){if(!blood.on)return;for(let i=0;i<n;i++){const v=rnd(2,big?9:6),a=atan2(dx,dz)+rnd(-.7,.7);BT.chip(S.t,x,y,z,sin(a)*v,rnd(1,big?8:5),cos(a)*v,rnd(3,6),rnd(.06,.15),.05,rnd(.06,.13),0,pick([0xb01020,0x8c0c1a,0xc8202c]),0,2)}
 for(let i=0;i<n/2;i++){const a=atan2(dx,dz)+rnd(-.5,.5),v=rnd(5,12);BT.streak(S.t,x,y,z,sin(a)*v,rnd(0,4),cos(a)*v,.28,.07,.8,0xd01525,9,1)}
 const d=rnd(.8,2.2);blood.add(S.t+.12,x+dx*d,z+dz*d,rnd(.35,.7)*(big?1.4:1),.15,atan2(dx,dz)+PI/2+PI/2,rnd(1.2,2))}
function hurt(p,dmg,dx,dz,force=0,up=0){
 if(p.dead)return;if(p.d.blue>0)dmg*=.4;p.hp-=dmg;p.flash=1;p.hitT=S.t;if(p.scripted&&p.team){after(0,()=>heard(p));if(!p.boss)p.hp-=dmg*3}if(p.team===0){if(S.done&&p.hp<20)p.hp=20;S.hurt=min(1,S.hurt+dmg/60);S.heat=1}
 if(p.hp<=0)die(p,dx,dz,force,up);else if(force>4&&!p.boss)knock(p,dx,dz,force,up)}
function knock(p,dx,dz,f,up){p.down=1;p.flat=-PI/2;p.sp=rnd(20);p.up=-1;p.vx=dx*f;p.vz=dz*f;p.vy=max(up,2);p.y=max(p.y,.02);p.rest=false;p.downT=S.t;p.path=[];p.yaw=atan2(-dx,-dz)}
function die(p,dx,dz,force,up){
 p.dead=true;p.hp=0;S.kills+=p.team;const f=max(force,2.2);knock(p,dx,dz,f,max(up,rnd(1.5,3)));p.spin=force>5?rnd(5,10):rnd(1,2.5);p.d.red=p.d.gold=p.d.blue=0;sound.play('hit');splash(p.x,p.y+1.3,p.z,dx,dz,force>5?14:9,true);p.face?.classList.add('dead');p.face?.classList.remove('sel')
 if(p.team===0){S.lost++;}
 if(p.boss)targetDead(p)}
function killPed(q,dx,dz,force,up){if(q.st==='dead')return;q.st='dead';S.civ++;q.vx=dx*force;q.vz=dz*force;q.vy=max(up,2);q.y=.1;q.spin=rnd(3,9);q.t0=S.t;splash(q.x,1.2,q.z,dx,dz,6,force>5);sound.play('scream')}
function scare(x,z,r){for(const q of peds)if(q.st!=='dead'&&hyp(q.x-x,q.z-z)<r&&q.st!=='gone'){if(q.st!=='run'){q.st='run';if(rnd()<.18)sound.play('scream',.7)}q.fx=x;q.fz=z;q.calm=S.t+9}}
function shards(b,q,n=5){const X=b.x+q.x*b.s,Z=b.z+q.z*b.s,out=b.side<0?1:-1,g=q.glass,c=g?0xbfe9f2:new T.Color(q.color).getHex();for(let i=0;i<n;i++){const s=g?rnd(.12,.38):rnd(.2,min(1.1,q.s*.45));BT.chip(S.t,X+out*.2,q.y+rnd(-.5,.5),Z+rnd(-.6,.6)*min(2,q.s),out*rnd(1,6),rnd(0,5),rnd(-3,3),rnd(5,8),s,g?.03:s*rnd(.3,.6),s*rnd(.5,1),0,c,0,2)}if(!g)BT.lobe(S.t,X+out*.3,q.y,Z,out*1.5,.3,0,rnd(.8,1.4),.3,rnd(.7,1.2),.3,3,0xe8d8cc)}
function hitBuilding(b,x,y,z,r,dmg,quiet){
 if(b.down)return 0;const lx=(x-b.x)*b.s,lz=(z-b.z)*b.s,P3=b.geo.attributes.position;let n=0,gl=0,lo=1e9,hi=-1;for(const q of b.bits){if(q.core||q.gone)continue;const dx=max(0,abs(q.x-lx)-.2),d=hypot(dx,q.y-y,(q.z-lz)*(q.s>6?.6:1));if(d>r+(q.s>6?.4:0))continue;q.hp-=dmg*(q.glass?3:1);if(q.hp>0)continue;q.gone=true;n++;if(q.glass)gl++;P3.array.fill(-50,q.f*3,(q.f+q.c)*3);for(let i=q.f*3;i<(q.f+q.c)*3;i++)P3.array[i]=i%3===1?-3:0;lo=min(lo,q.f);hi=max(hi,q.f+q.c);if(n<9)shards(b,q,n<4?5:3)}
 if(hi>0){P3.clearUpdateRanges();P3.addUpdateRange(lo*3,(hi-lo)*3);P3.needsUpdate=true}if(gl)sound.play('glass',min(1,.4+gl*.2));return n}
function hitCar(c,d){if(!c.alive)return;c.hp-=d;if(c.hp<35&&c.burn<0){c.burn=S.t}if(c.hp<=0)blowCar(c)}
function blowCar(c){if(!c.alive)return;c.alive=false;c.burn=S.t;S.cars++;city.char(c);boom.burst({kind:'vehicle',t:S.t,p:{x:c.x,y:.8,z:c.z},k:.62,seed:c.x*31+c.z,dir:null});c.vy=8.5;c.spin=rnd(-1,1)>0?3.4:-3.4;c.y=.05;c.v=0;sound.play('boom');blast(c.x,c.z,6,150,c);if(c.boss){if(S.boss&&!S.boss.dead&&S.boss.inCar){if(S.boss.inCar){S.boss.rig.root.visible=true;S.boss.inCar=false;S.boss.x=c.x;S.boss.z=c.z;S.boss.y=1}die(S.boss,.5,.6,7,11)}}city.stale=true;if(c.boss&&S.stage==='go'){note('His car blows up');alarm('shot')}}
function hitProp(p,d,dx=0,dz=0){if(!p.alive)return;p.hp-=d;if(p.hp>0)return;p.alive=false;city.place(p);city.stale=true
 if(p.k==='pump'){boom.burst({kind:'vehicle',t:S.t,p:{x:p.x,y:1,z:p.z},k:.55,seed:p.x*3+p.z,dir:null});sound.play('boom');blast(p.x,p.z,5,140,p);if(!S.fuel){S.fuel=S.t;after(.75,stationUp)}return}
 const c={lamp:[0xfff0dc,0xffd993],tree:[0x6fbf9c,0x7b5646],planter:[0xf3e2d3,0x6b4c43,0xff8f9e],kiosk:[0xffcf6b,0xe8503f],table:[0xfff7ea,0x2ba39b,0xe8503f],bench:[0xf58f7c],meter:[0x2ba39b],palm:[0x3f8f6c,0x57a878,0x94705f],police:[0xfbe6cf,0xdd4a3a,0x24958f],rope:[0xf5b233],bin:[0x24958f,0xffffff],post:[0xdd4a3a]}[p.k]||[0xfbe6cf],h={lamp:5,tree:4,planter:1,kiosk:2.4,table:.9,bench:.8,meter:1.2,palm:6,police:2,rope:.8,bin:.7,post:1}[p.k]||1;for(let i=0;i<12;i++)BT.chip(S.t,p.x+rnd(-.5,.5)*(p.hw||.5),rnd(.2,h),p.z+rnd(-.5,.5)*(p.hd||.5),dx*4+rnd(-3,3),rnd(1,6),dz*4+rnd(-3,3),rnd(6,9),rnd(.15,.6),rnd(.1,.35),rnd(.15,.5),0,pick(c),0,2);for(let i=0;i<4;i++)BT.lobe(S.t,p.x,rnd(.3,h*.6),p.z,rnd(-1.5,1.5),.5,rnd(-1.5,1.5),rnd(.8,1.5),.3,1,.4,3,0xe8d8cc);sound.play('hit')}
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
 const w=WEP[p.weapon],dull=!p.team&&!(p.d.gold>0||p.d.blue>0),m=p.rig.muzzle,g=p.rig.gun;p.recoil=1;p.cd=w.rate*rnd(.9,1.15)/(p.team&&p.d.red>0?2:1)*(p.team?2.2:dull?p.d.red>0?.8:DULL.rate:p.d.gold>0?1.5:1);m.set(0,.05,p.weapon==='minigun'?1.35:p.weapon==='rocket'?1.2:.6).applyQuaternion(g.q).add(g.p)
 const ty=t.y??1.35,dx=t.x-p.x,dz=t.z-p.z,d=hyp(dx,dz)||1;let spread=w.spread*(p.d.red>0?1.5:1)*(p.d.gold>0?.25:1)*(dull?DULL.spread:1)*(p.crash>0?2:1)*(p.team?2.1:1);const a=atan2(dx,dz)+rnd(-1,1)*spread,ux=sin(a),uz=cos(a)
 boom.burst({kind:'muzzle',t:S.t,p:{x:m.x,y:m.y,z:m.z},k:p.weapon==='rocket'?.9:p.weapon==='minigun'?.42:.3,seed:S.t*91+p.x});sound.play(p.team&&p.weapon==='pistol'?'enemy':w.snd,p.team?.8:1);{const hush=!p.team&&p.weapon==='pistol';if(!p.team&&!p.shot){p.shot=true;note(num(p)+' fires')}if(!hush||S.alarm!==undefined)scare(p.x,p.z,22);if(!hush&&!p.team)alarm('shot')}S.heat=1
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
 const dmg=w.dmg*(p.team?(p.weapon==='pistol'?DULL.foe:.34):1)
 if(hit?.who)after(D/v,()=>{const q=hit.who;if(!q.boss||(S.leak=(S.leak||0)+1)%5===1)splash(q.x,q.y+1.35,q.z,ux,uz,p.weapon==='rifle'?6:q.boss?2:4);sound.play('hit',.7);hurt(q,dmg,ux,uz,p.weapon==='rifle'?6.5:p.weapon==='minigun'&&q.hp<=dmg?5:0,p.weapon==='rifle'?3:2.5)})
 else if(hit?.ped)after(D/v,()=>killPed(hit.ped,ux,uz,4,2.5));else if(hit?.o)after(D/v,()=>impact(hit.o,hx,hy,hz,ux,uz,dmg,p.weapon));else if(!hit&&!high)boom.burst({kind:'hit',t:S.t+D/v,p:{x:hx,y:0,z:hz},k:.2,seed:hx*7})}
function sees(p,q){if(p.y>3)return city.clear({x:p.x>0?8.3:-8.3,z:p.z},q,2.5);if(q.y>3)return city.clear(p,{x:q.x>0?8.3:-8.3,z:q.z},2.5);return city.clear(p,q)}
function turnTo(p,yaw,dt){const k=p.d.gold>0?3.2:p.d.red>0?16:9,d=angTo(p.yaw,yaw);p.yaw+=clamp(d,-k*dt,k*dt);return abs(d)<.16}
// ---------- the killer off his leash, and the rivals: pick a man, find cover, dive in, look up, fire
function brain(p,dt){
 if(p.roof){let b=null,d=48;for(const q of agents())if(dist(p,q)<d&&sees(p,q)){d=dist(p,q);b=q}return b}
 const en=p.team?agents():foes().filter(q=>!q.gone);p.think-=dt;p.modeT-=dt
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
 if(p.scripted&&!p.down&&!p.dead)return
 // thrown, or lying where he fell
 if(p.down){p.speed=0;p.aim=0;if(!p.rest){p.vy-=15*dt;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.lean=p.y>.12?p.lean-p.spin*dt:p.lean+angTo(p.lean,p.flat)*min(1,dt*13);const b=city.B.find(b=>!b.down&&p.x>b.x0&&p.x<b.x1&&p.z>b.z0&&p.z<b.z1);const fy=b&&p.y>b.h-.8?b.h+.3:0;if(b&&!fy){p.x+=(abs(p.x)<abs(b.side<0?b.x1:b.x0)?0:(b.side<0?b.x1:b.x0)-p.x+(b.side<0?.4:-.4));p.vx*=-.3}
   if(p.y<=fy){p.y=fy;if(p.vy<-4&&!p.bounced){p.vy*=-.28;p.bounced=true;p.vx*=.5;p.vz*=.5}else{p.vy=0;const k=Math.exp(-dt*5);p.vx*=k;p.vz*=k;{const L=p.flat;p.lean=((p.lean+PI)%6.2832+6.2832)%6.2832-PI;p.lean+=angTo(p.lean,L)*min(1,dt*13)}if(abs(p.vx)+abs(p.vz)<.2&&abs(angTo(p.lean,p.flat))<.04){p.rest=true;p.lean=p.flat;p.bounced=false;if(p.dead&&fy===0)blood.add(S.t,p.x-sin(p.yaw)*1.2,p.z-cos(p.yaw)*1.2,rnd(.8,1.15),3)}}}}
  else if(!p.dead){if(p.up<0){if(S.t-p.downT>.9)p.up=.0}else{p.up+=dt*2.3*mul(p);p.lean+=angTo(p.lean,0)*min(1,dt*7);if(p.up>2.1){p.down=0;p.up=-1;p.y=0;if(p.back){const b=p.back;p.back=null;go(p,b.x,b.z);p.forced=true}}}}
  return}
 const wild=p.d.blue>0||p.ai;let foe=null,face=null
 if(wild&&!p.runner)foe=brain(p,dt)
 else{if(!p.runner)p.crouch=0;if(p.team===0&&S.stage==='go'&&!p.order&&!p.path.length){p.crouch=!p.sent||routeOf(p.no).low&&!p.fired?1:0;const q=S.boss;if(!S.done)turnTo(p,atan2(q.x-p.x,q.z-p.z),dt*.5)}if(p.order){const o=p.order,t=o.who||o.obj;if(o.who?o.who.dead||o.who.gone||o.idle&&!sees(p,o.who):o.obj.bits?o.obj.down:!o.obj.alive){p.order=null;p.path=[]}else{const q=aimAt(p,o),d=hypot(q.x-p.x,q.z-p.z,(q.y||0)>3?q.y-1:0),ok=d<reach(p)*.98&&(o.obj||sees(p,o.who));if(ok){foe=q;foe.t=o}if(ok&&(d<reach(p)*.7||!(o.who&&o.who.speed>1)&&!(o.obj&&o.obj.v>1))){p.path=[];p.repath=0}else{p.repath=(p.repath||0)-dt;if(p.repath<=0){p.repath=.7;p.path=city.path(p,o.who||{x:q.x+(o.obj?.bits?-o.obj.side*1.5:0),z:q.z})}}}}}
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
function populate(){birds.reset();peds=[];for(let i=0;i<60;i++){const s=i%2?1:-1,q={x:s*rnd(5.5,7.6),z:i<8?rnd(-46,-76):rnd(-80,-172),fem:rnd()<.5,yaw:0,ph:rnd(6),v:rnd(1.1,1.7),dir:rnd()<.5?1:-1,st:'walk',y:0,roll:0,up:0,calm:0,vx:0,vy:0,vz:0,lane:0};q.lane=q.x;if(i>49){q.z=-88+pick([-6,6])+rnd(-1,1);q.x=rnd(-40,40);q.cross=q.z}peds.push(q);crowd.dress(i,q.fem)}}
function walkers(dt){birds.step(dt,S.alarm!==undefined,(x,z)=>P.some(p=>!p.dead&&p.speed>1&&abs(p.x-x)<1.7&&abs(p.z-z)<1.7));crowd.begin();let j=-1;for(const q of peds){j++;let st=0;
  if(q.st==='dead'&&q.y<=0)st=.85;if(q.st==='walk'){st=.55;if(q.cross){q.x+=q.dir*q.v*dt;if(abs(q.x)>42)q.dir=-Math.sign(q.x);q.yaw=q.dir>0?PI/2:-PI/2}else{q.z+=q.dir*q.v*dt;if(q.z<-176)q.dir=1;if(q.z>-42)q.dir=-1;q.yaw=q.dir>0?0:PI;q.x+=(q.lane-q.x)*dt}q.ph+=dt*q.v*4.2;q.up=max(0,q.up-dt*2)}
  else if(q.st==='run'){st=1;const v=4.6+q.v,side=abs(q.z+88)<9&&!(abs(q.fz+88)<12&&abs(q.fx)>9);let dx=0,dz=0;if(side||abs(q.x)>9){dx=Math.sign(q.x||1)}else dz=q.z>q.fz?1:-1;if(q.z<-184)dx=Math.sign(q.x);q.x+=dx*v*dt+(abs(q.x)<8&&!dx?(clamp(q.lane,-6.8,6.8)-q.x)*dt*2:0);q.z+=dz*v*dt;q.z=clamp(q.z,-186,-37);q.yaw+=angTo(q.yaw,atan2(dx,dz))*min(1,dt*9);q.ph+=dt*17;q.up=min(1,q.up+dt*5);if(abs(q.x)>48||q.z<-185)q.st='gone';if(S.t>q.calm){q.st='walk';q.cross=abs(q.x)>8.4?q.z:0;q.dir=q.cross?Math.sign(q.x):dz||1}}
  else if(q.st==='dead'){if(q.y>0||q.vy>0){q.vy-=15*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.y+=q.vy*dt;q.roll+=q.spin*dt;for(const b of city.B)if(!b.down&&q.x>b.x0&&q.x<b.x1&&q.z>b.z0&&q.z<b.z1){q.x=b.side<0?b.x1+.3:b.x0-.3;q.vx=0}if(q.y<=0){q.y=0;q.vy=0;q.vx=q.vz=0;q.roll=PI/2;q.ph=.9;blood.add(S.t,q.x-cos(q.yaw)*1.25,q.z+sin(q.yaw)*1.25,rnd(.7,1.1),3)}}}
  if(q.st==='gone')continue;if(abs(q.z-V.z)>42)continue;if(q.st!=='dead'){for(const o of city.props){if(!o.alive||abs(o.z-q.z)>2.4||abs(o.x-q.x)>2.4)continue;const hx=(o.hw||o.r)+.34,hz=(o.hd||o.r)+.34,ex=q.x-o.x,ez=q.z-o.z,ax=hx-abs(ex),az=hz-abs(ez);if(ax>0&&az>0){const u=min(1,dt*9);if(ax<az||q.lane&&!q.cross)q.x+=(ex<0?-1:1)*ax*u;else q.z+=(ez<0?-1:1)*az*u}}
   for(const o of peds)if(o!==q&&o.st!=='dead'&&o.st!=='gone'){const ex=q.x-o.x,ez=q.z-o.z;if(abs(ex)<.75&&abs(ez)<.75){const d=hypot(ex,ez)||.01;if(d<.75){const u=(.75-d)*.5*min(1,dt*6);q.x+=ex/d*u;q.z+=ez/d*u}}}}crowd.put(j,q.x,q.y+(q.st==='dead'&&q.y<=0?.16:0),q.z,q.yaw,q.st==='dead'?-q.roll:q.st==='run'?.14:0,0,q.ph,st,q.st==='dead'?.16:q.up,q.fem);}
 crowd.flush()}
// ---------- camera: close while it is quiet, wider when the shooting starts
const V={x:0,z:0,W:9.5,az:.42,azT:.42,pitch:.76,zoom:1,d:40,intro:1,fx:0,fz:0,fy:0}
const asp0=()=>cam.aspect
function camera(dt,rdt){
 const A=agents(),L=S.cine&&S.t<S.cine.until?S.cine:null,sel=S.sel>=0?A.filter(p=>p.no===S.sel):A;S.heat=max(0,S.heat-rdt/4.5);let x=V.x,z=V.z,W=9.5
 const as=cam.aspect,tall=as<1,ca=cos(V.az),sa=sin(V.az),sp=sin(V.pitch);let hard=0
 if(L){x=L.who?L.who.x:L.x;z=L.who?L.who.z:L.z;W=L.W}
 else if(S.stage==='pick'){const h=himAt(S.clock);x=h.x*.8;z=h.z;W=tall?10.5:19}
 else if(S.stage==='go'){// first the target and the man nearest him; everyone else only if they fit without shrinking the picture
  const b=S.boss,loud=S.alarm!==undefined,M=A.filter(p=>p.sent).sort((p,q)=>dist(p,b)-dist(q,b)),near=M[0]?dist(M[0],b):99,mx=tall?16.5:30,mn=tall?11:18,box=Q=>{let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of Q){const lead=p===b&&!b.dead&&p.speed>1?2.8:0,X=p.x+sin(p.yaw)*lead,Z=p.z+cos(p.yaw)*lead,u=X*ca-Z*sa,v=X*sa+Z*ca;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}return {u:(u0+u1)/2,v:(v0+v1)/2,W:max((u1-u0+(tall?4.4:6))/(tall?.96:.74),((v1-v0)*sp+4.6)/(tall?.60:.66)*as)}}
  let Q=(!b.gone&&(loud||near<(tall?15:26))||!M.length)?[b]:[],B;for(const p of M){const t=box([...Q,p]);if(!Q.length||t.W<=mx||Q.length===1&&Q[0]===b&&t.W<=mx*1.12)Q.push(p)}
  if(loud)for(const f of foes())if(!f.boss&&!f.gone&&!f.roof&&box([...Q,f]).W<=mx)Q.push(f);B=box(Q);x=B.u*ca+B.v*sa;z=-B.u*sa+B.v*ca;W=clamp(B.W,mn,mx*1.12);if(S.preview)W=max(W,S.preview==='gold'?24:14)}
 // a sprung camera: no jolts when somebody joins or leaves the picture
 const spr=(q,to,t)=>{const o=2/t,e=1/(1+o*rdt+.48*o*o*rdt*rdt+.235*o*o*o*rdt**3),d=V[q]-to,m=((V['v'+q]||0)+o*d)*rdt;V['v'+q]=((V['v'+q]||0)-o*m)*e;V[q]=to+(d+m)*e},far=hypot(V.x-x,V.z-z)>34;if(far&&!L&&V.intro<=0){V.x=x;V.z=z;V.vx=V.vz=0}const tt=L?.34:S.stage==='pick'?.7:S.alarm!==undefined?.5:.85;spr('x',x,tt);spr('z',z,tt);spr('W',W*(L?1:V.zoom),L?.42:1.7);V.az+=(V.azT-V.az)*(1-Math.exp(-rdt*7));V.pitch=lerp(V.pitch,L&&L.low?.60:S.stage==='pick'?.8:.78,1-Math.exp(-rdt*2.4))
 const asp=cam.aspect,tn=Math.tan(15*PI/180);V.d=max(V.W/(2*tn*asp),V.W*1.15/(2*tn));const c=cos(V.pitch),X=V.x+sin(V.az)*c*V.d,Y=sin(V.pitch)*V.d,Z=V.z+cos(V.az)*c*V.d
 // leave the bottom of a tall screen to the buttons
 const off=asp<1?V.d*tn*(L&&L.low?.34:S.stage==='pick'?.2:.06):V.d*tn*.05,ox=-sin(V.az)*0,lift=off/sin(V.pitch);const sx=sin(V.az)*lift*-1*-1,sz=cos(V.az)*lift*-1*-1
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
 S.real=(S.real||0)+rdt;city.near_(V.intro>0?18:V.z-4,V.intro>0?70:46,V.intro>0);subs();LOOK.uT.value+=rdt;R.getDrawingBufferSize(LOOK.uRes.value)}
const sv=new T.Vector3()
function subs(){{const b=S.boss,c=boom.keepClear.value,on=b&&!b.inCar&&!b.gone&&V.intro<=0;c.set(b?b.x:0,1.1,b?b.z:0,lerp(c.w,on?(S.done?1:.72):0,.12))}tags();const U=LOOK.uSub.value,a=cam.aspect,L=V.intro>0?[]:[...(S.boss&&!S.boss.inCar&&!S.boss.gone?[S.boss]:[]),...agents(),...foes().filter(p=>!p.boss&&!p.gone)];for(let i=0;i<7;i++){const p=L[i];if(!p){U[i].set(0,0,-1,0);continue}sv.set(p.x,p.y+1,p.z).applyMatrix4(cam.matrixWorldInverse);const z=-sv.z;sv.applyMatrix4(cam.projectionMatrix);U[i].set(sv.x*a,sv.y,z,1.9/(z*Math.tan(cam.fov*PI/360)))}}
// a number for each of our men: under him, or at the edge of the picture when he is out of it
const TAG=[0,1,2,3].map(i=>{const e=document.createElement('div');e.className='tag';e.innerHTML='<i></i><b>'+NUM[i]+'</b>';$('hud').prepend(e);return e})
function tags(){const w=innerWidth,h=innerHeight;for(let i=0;i<4;i++){const e=TAG[i],p=P.find(p=>p.team===0&&p.no===i);if(!p||p.dead||S.stage!=='go'||S.done){e.style.opacity=0;continue}sv.set(p.x,.1,p.z).project(cam);let X=(sv.x+1)/2*w,Y=(1-sv.y)/2*h+15;const L=26,U=108,D=h-(h>w?132:40),out=X<8||X>w-8||Y<U-20||Y>D+14;let a=0;if(out){const cx=clamp(X,L,w-L),cy=clamp(Y,U,D);a=atan2(Y-cy,X-cx);X=cx;Y=cy}e.classList.toggle('out',out);e.style.opacity=1;e.style.transform=`translate(${X.toFixed(1)}px,${Y.toFixed(1)}px)`;e.firstChild.style.transform=`rotate(${a}rad)`}}
// ---------- the plan: his day, who watches, and what each of the four will do
const START=[[[.4,-78.6],[-1.2,-78.2],[.2,-76.2],[-1.4,-75.8]],[[-1.4,-173],[.2,-173.4],[1.8,-173],[.4,-175]]],PACE=3.4,WALK=1.9
const PLAN=['pistol','minigun','rocket','rifle'].map(w=>({w,pts:[],tr:'first',aim:null,go:0}))
let DAY=null,scan={ticks:[],ok:[]}
function makeDay(){// the routine, as a list of walks and waits. Everything about it follows from the time
 const s=[],st=[['paper',7.5,-105.4,-PI/2,8],['lunch',-7.15,-101.6,PI/2,16],['car',-7.5,-129.2,-PI/2,2.5]].filter(q=>q[0]==='car'||TARGET[who].day.includes(q[0]));let t=8,a={x:8.1,z:-130};s.push({t0:0,t1:8,a,b:a,yaw:-PI/2,hide:true});const at={}
 for(const [n,x,z,yaw,d] of st){let c=a;for(const q of city.path(a,{x,z})){const l=dist(c,q);if(l<.01)continue;s.push({t0:t,t1:t+l/WALK,a:c,b:q});t+=l/WALK;c=q}at[n]=t+.6;s.push({t0:t,t1:t+d,a:c,b:c,yaw,n});t+=d;a=c}
 DAY={s,at,car:t,leave:t+3,end:t+9}}
const seg=t=>DAY.s.find(q=>t<q.t1)||DAY.s[DAY.s.length-1]
function himAt(t){const q=seg(t),u=clamp((t-q.t0)/max(.01,q.t1-q.t0)),x=lerp(q.a.x,q.b.x,u),z=lerp(q.a.z,q.b.z,u);let yaw=q.yaw;if(yaw===undefined){const f=(T0)=>{const g=seg(T0),k=clamp((T0-g.t0)/max(.01,g.t1-g.t0));return [lerp(g.a.x,g.b.x,k),lerp(g.a.z,g.b.z,k)]},A=f(t-.35),B=f(t+.35);yaw=atan2(B[0]-A[0],B[1]-A[1])}
 return {x,z,yaw,v:q.yaw===undefined?WALK:0,hide:!!q.hide||t>=DAY.car,sit:q.n==='lunch'}}
const WATCH=[{f:1.75,s:.95,look:0},{f:-1.75,s:-.95,look:PI},{x:7.6,z:-126.6,yaw:-PI/2,sw:.95,per:9},{pat:[[-6.8,-95.5],[6.3,-95.5]],v:1.5,wait:2.2},{x:-7.3,z:-125.9,yaw:.25,sw:.8,per:11},{x:-9.5,z:-111,y:12.82,yaw:PI/2,sw:.75,per:15,roof:true},{pat:[[6.4,-146.5],[-6.6,-146.5]],v:1.4,wait:2.6}]
function guardAt(i,t){if(OFF.has(i))return {x:500,z:500,y:0,yaw:0,v:0,hide:true};const g=WATCH[i];if(g.f){const h=himAt(t),s=sin(h.yaw),c=cos(h.yaw);return {x:h.x+s*g.f+c*g.s,z:h.z+c*g.f-s*g.s,y:0,yaw:h.yaw+g.look+sin(t*.9+i)*.55,v:h.v,hide:h.hide&&t<9}}
 if(g.pat){const [a,b]=g.pat,l=abs(b[0]-a[0]),leg=l/g.v+g.wait,k=t%(leg*2),back=k>=leg,m=back?k-leg:k,u=clamp(m*g.v/l),x=back?lerp(b[0],a[0],u):lerp(a[0],b[0],u),still=u>=1;return {x,z:a[1],y:0,yaw:still?(g.pat[0][1]<-127?PI:0)+sin((m-l/g.v)/g.wait*PI*2)*.9:(back?-PI/2:PI/2),v:still?0:g.v}}
 return {x:g.x,z:g.z,y:g.y||0,yaw:g.yaw+sin(t/g.per*2*PI)*g.sw,v:0,roof:g.roof}}
// a drawn weapon is seen from much further than a pistol under a coat
const SEEN={pistol:5.5,rifle:9,minigun:13,rocket:13},CONE=.52
function spots(g,a){const dx=a.x-g.x,dz=a.z-g.z,d=hyp(dx,dz),r=g.roof?(a.w==='pistol'?0:25):SEEN[a.w];if(g.hide||d>r||abs(angTo(g.yaw,atan2(dx,dz)))>(g.roof?.4:CONE))return false
 if(g.roof)return city.clear({x:-8.3,z:g.z},a,2.5);return city.clear(g,a,a.low?.6:1.35)}
const coverNear=(x,z)=>city.props.some(p=>p.alive&&p.cover&&abs(x-p.x)<p.hw+.95&&abs(z-p.z)<p.hd+.95)||city.cars.some(c=>c.alive&&c!==city.getaway&&c!==city.moving&&abs(x-c.x)<c.hw+.95&&abs(z-c.z)<c.hd+.95)
const startOf=i=>{const p=PLAN[i],e=p.pts[p.pts.length-1];const [x,z]=START[e&&e.z<-127?1:0][i];return {x,z}},postOf=i=>PLAN[i].pts[PLAN[i].pts.length-1]||startOf(i)
function routeOf(i){const p=PLAN[i];if(p.r)return p.r;const r=[startOf(i)];let l=0;for(const q of p.pts)for(const k of city.path(r[r.length-1],q)){const d=dist(r[r.length-1],k);if(d>.02){l+=d;r.push(k)}}r.len=l;r.low=coverNear(r[r.length-1].x,r[r.length-1].z);return p.r=r}
function manAt(i,t){const r=routeOf(i);let d=max(0,t-PLAN[i].go)*PACE;if(d<=0&&r.length>1)return {x:r[0].x,z:r[0].z,yaw:PI,v:0,w:PLAN[i].w,low:false,home:true};for(let k=1;k<r.length;k++){const l=dist(r[k-1],r[k]);if(d<l)return {x:lerp(r[k-1].x,r[k].x,d/l),z:lerp(r[k-1].z,r[k].z,d/l),yaw:atan2(r[k].x-r[k-1].x,r[k].z-r[k-1].z),v:PACE,w:PLAN[i].w,low:false};d-=l}
 const e=r[r.length-1],q=aimSpot(i,whenOf(i));return {x:e.x,z:e.z,yaw:atan2(q.x-e.x,q.z-e.z),v:0,w:PLAN[i].w,low:r.low&&r.length>1,there:true}}
// when a man fires. 'First shot' waits for whoever goes first
function whenOf(i){const f=p=>p.tr==='first'?1e9:DAY.at[p.tr];if(PLAN[i].tr!=='first')return DAY.at[PLAN[i].tr];const m=min(...PLAN.filter(p=>p.tr!=='first'&&p.pts.length).map(f));return m<1e8?m+.4:DAY.car}
function aimObj(a){if(!a)return null;return a.k==='pump'?{obj:city.pumps[a.i]}:a.k==='car'?{obj:city.cars[a.i]}:a.k==='bld'?{obj:city.B[a.i],y:a.y,z:a.z}:{who:S.guards[a.i]}}
function aimSpot(i,t){const a=PLAN[i].aim;if(!a)return himAt(min(t,DAY.car));if(a.k==='guard')return guardAt(a.i,t);const o=aimObj(a).obj;return o.bits?{x:o.side<0?o.x1:o.x0,z:a.z}:{x:o.x,z:o.z}}
// walk the plan through in advance: who gets seen, and whether each shot can land
function rescan(){scan={ticks:[],ok:[]};for(let i=0;i<4;i++){const stop=min(whenOf(i),DAY.car),r=routeOf(i);let run=0;for(let t=.5;t<stop;t+=.25){const a=manAt(i,t);if(a.home){run=0;continue}let s=false;for(let g=0;g<WATCH.length&&!s;g++)s=spots(guardAt(g,t),a);run=s?run+1:0;if(run===3){scan.ticks.push({t,i});break}}
  const p=PLAN[i],w=whenOf(i),e=postOf(i),q=aimSpot(i,w),d=hyp(q.x-e.x,q.z-e.z),far=d>WEP[p.w].range,o=aimObj(p.aim)?.obj,late=p.go+r.len/PACE>w+.2,h=city.ray(e.x,e.z,(q.x-e.x)/d,(q.z-e.z)/d,d-.4,1.35,1.7),blk=h.o&&h.o!==o;const inWay=!p.aim&&[0,1].some(g=>{const v=guardAt(g,w),ex=v.x-e.x,ez=v.z-e.z,f=(ex*(q.x-e.x)+ez*(q.z-e.z))/d;return f>.5&&f<d&&abs(ex*(q.z-e.z)-ez*(q.x-e.x))/d<.55});scan.ok.push(late?'Late':far?'Must get closer':blk?'Must step out':inWay&&p.w!=='rocket'?'Guard in the way':'')}}
function changed(i){PLAN[i].r=null;rescan()}
// put everybody where the clock says
function pose(p,q,dt){const d=hyp(p.x-q.x,p.z-q.z);p.x=q.x;p.z=q.z;p.y=q.y||0;p.yaw+=angTo(p.yaw,q.yaw)*(d>1.5?1:min(1,dt*9+.02));p.speed=S.stage==='go'||S.play?q.v:0;p.crouch=q.sit?.45:q.low?1:0;p.aim=0;p.gone=!!q.hide}
function place(dt){const t=S.clock;if(S.boss.scripted&&!S.boss.dead&&!S.boss.inCar)pose(S.boss,himAt(t),dt);S.guards.forEach((g,i)=>{if(g.scripted&&!g.dead&&!g.down)pose(g,guardAt(i,t),dt)});if(S.stage==='pick')P.forEach(p=>{if(p.team===0)pose(p,manAt(p.no,t),dt)})}
function reset(){
 for(const p of P)p.rig.free();P=[];peds=[];rockets=[];later=[];if(city)city.free3();boom.clear();blood.clear();city=new City(scene);makeDay()
 S={t:(S.t||0)+20,stage:'pick',clock:8.5,sel:-1,used:{},kills:0,civ:0,falls:0,cars:0,lost:0,heat:0,hurt:0,slow:0,fires:[],cine:null,start:0,log:[],cued:{},taps:0,play:true};blood.on=bloodOn;
 PLAN.forEach(p=>Object.assign(p,{pts:[],tr:'first',aim:null,go:0,r:null}));PLAN.forEach((p,i)=>{const s=startOf(i);person({team:0,no:i,x:s.x,z:s.z,yaw:PI,hp:100,max:100,weapon:p.w,scripted:true})})
 S.boss=person({x:8,z:-130,suit:'teal',boss:true,runner:true,hp:80,max:80,base:4.9,yaw:-PI/2,scripted:true});S.guards=WATCH.map((g,i)=>person({x:g.x||8,z:g.z||-130,y:g.y||0,roof:g.roof,weapon:g.roof?'rifle':g.f&&TARGET[who].heavy?'minigun':'pistol',hp:g.roof?40:g.f?80:60,base:4.6,scripted:true,gi:i}))
 S.boss.max=S.boss.hp=TARGET[who].hp;S.boss.base=TARGET[who].run||4.9;city.getaway.hp=TARGET[who].car;S.guards.forEach((g,i)=>{if(OFF.has(i)){g.dead=g.rest=g.gone=true;g.scripted=false;g.x=500;g.z=500}});populate();ride(true);city.car(-2.6,-176.5,0,'#1a1820','#1a1820',true);city.stale=true;for(const c of ['red','gold','blue'])$(c).classList.remove('show','pulse','weak')
 document.body.className='pick';coach();hint('');faces();place(1);pickUI()}
// ---------- the only screen before the attack: who dies
const TARGET=[
 {name:'The Bookkeeper',say:'Buys a paper. No guards.',danger:1,teach:'gold',day:['paper'],on:[],hp:620,car:700},
 {name:'The Courier',say:'Long lunch. Fast on his feet.',danger:2,teach:'red',day:['lunch'],foot:{x:-33.2,z:-88.4},on:[3],hp:380,run:5.3,car:380},
 {name:'The Lawyer',say:'Two guards with miniguns.',danger:3,teach:'blue',day:['paper','lunch'],heavy:true,on:[0,1,3,6],hp:760,car:420},
 {name:'The Boss',say:'Seven guards. Good luck.',danger:4,day:['paper','lunch'],on:[0,1,2,3,4,5,6],hp:400,car:400}]
let who=0,OFF=new Set(),dead=new Set(),taught=new Set(),lastPlan=-1
try{dead=new Set(JSON.parse(localStorage.bf_dead||'[]'));taught=new Set(JSON.parse(localStorage.bf_taught||'[]'))}catch(e){}
who=max(0,TARGET.findIndex((_,i)=>!dead.has(i)))
const keep=()=>{try{localStorage.bf_dead=JSON.stringify([...dead]);localStorage.bf_taught=JSON.stringify([...taught])}catch(e){}}
function pickUI(){const q=TARGET[who];$('wname').textContent=q.name;$('wsay').textContent=q.say;$('wpips').innerHTML=TARGET.map((_,i)=>`<i class="${i<q.danger?'on':''}"></i>`).join('')+(dead.has(who)?'<em>Dead once already</em>':'')}
function aimFor(n){who=(n+TARGET.length)%TARGET.length;OFF=new Set([0,1,2,3,4,5,6].filter(i=>!TARGET[who].on.includes(i)));lastPlan=-1;$('end').classList.remove('on');reset();S.clock=DAY.at[TARGET[who].day[0]]-3}
$('prev').onclick=()=>{sound.play('tap');aimFor(who-1)};$('next').onclick=()=>{sound.play('tap');aimFor(who+1)}
$('send').onclick=()=>{if(S.stage==='pick')send()}
// the four of them choose. Each way in was played out by script many times before it was allowed on the list
function send(){const L=PLANS[who];let k=floor(Math.random()*L.length);if(k===lastPlan)k=(k+1)%L.length;lastPlan=k;orders(L[k]);launch();hint({paper:'They chose the newsstand',lunch:'They chose his lunch',car:'They chose his car'}[L[k].at],'',3)}
function orders(q){PLAN.forEach((p,i)=>{const [x,z,go,lead]=q.m[i];p.pts=[{x,z}];p.go=go;p.tr=lead?q.at:'first';p.aim=null;p.r=null})}
const clock=t=>floor(t/60)+':'+String(floor(t%60)).padStart(2,'0')
// ---------- the attack. From here the player has three buttons
function launch(){
 S.stage='go';S.start=S.t;S.sel=-1;S.play=false;document.body.className='run';sound.play('show');S.hit=min(...PLAN.map((p,i)=>whenOf(i)));S.clock=max(0,min(...PLAN.map(p=>p.go))-1,S.hit-8.5);place(1)
 for(const p of P)if(p.team===0){const r=routeOf(p.no);p.scripted=false;p.weapon=PLAN[p.no].w;p.base=PACE;p.path=[];p.go=PLAN[p.no].go;{let d=max(0,S.clock-p.go)*PACE,k=1,a=r[0];while(k<r.length&&d>=dist(a,r[k])){d-=dist(a,r[k]);a=r[k++]}if(k<r.length){const l=dist(a,r[k])||1;a={x:lerp(a.x,r[k].x,d/l),z:lerp(a.z,r[k].z,d/l)};p.yaw=atan2(r[k].x-a.x,r[k].z-a.z)}p.x=a.x;p.z=a.z;p.way=r.slice(k).map(q=>({...q}))}p.sent=true;p.seen=0}
 faces();for(const c of ['red','gold','blue'])if(taught.has(c))show(c,false);S.ff=false}
const num=p=>NUM[p.no],note=s=>S.log.push([S.clock,s])
function alarm(why,p){if(S.alarm!==undefined)return;S.alarm=S.clock;S.ff=false;S.heat=1;if(why==='seen'){note(num(p)+' is seen');hint('Seen!','',1.6);sound.play('show')}else hint('')
 scare(S.boss.x,S.boss.z,40);S.guards.forEach((g,i)=>{if(g.dead)return;g.scripted=false;g.gone=false;g.ai=true;g.mode='';g.think=rnd(.35,.9);if(i<2)after(1.3+i*.3,()=>{if(!g.dead)take('red',[g],true)})})
 const b=S.boss;b.scripted=false;if(b.gone&&!b.inCar&&S.clock<9){b.gone=false}if(!b.dead&&!b.inCar)note('He runs')
 for(const q of P)if(q.sent&&!q.dead&&!q.fired)fire(q)}
function fire(p){p.fired=true;p.way=null;const a=aimObj(PLAN[p.no].aim);p.path=[];p.order=a&&(a.who?!a.who.dead:a.obj.bits?!a.obj.down:a.obj.alive)?a:{who:S.boss};p.repath=0;p.foe=null;p.t0=S.clock}
// somebody was hit quietly: did anyone notice?
function heard(v){if(S.stage!=='go'||S.alarm!==undefined)return;if(S.guards.some(g=>!g.dead&&g!==v&&!g.gone&&dist(g,v)<15&&(g.roof||city.clear(g,v))))alarm('shot');else if(v===S.boss)alarm('shot')}
function lose(why){if(S.done||S.over)return;S.over=S.t;note(why);S.why=why}
function lesson(dt){
 if(S.stage==='pick'){S.clock+=dt*1.2;if(S.clock>=DAY.car-1)S.clock=8.2;place(dt);return}
 S.clock+=dt;const b=S.boss,c=city.getaway,A=agents(),t=S.clock,quiet=S.alarm===undefined;place(dt);if(t>S.hit-1.2)S.ff=false
 // the eyes
 S.eye=(S.eye||0)-dt;if(quiet&&S.eye<=0){S.eye=.1;for(const p of A){let s=false;if(!p.down&&!p.way)for(const g of S.guards)if(!g.dead&&!g.down&&spots(g,{x:p.x,z:p.z,w:p.weapon,low:p.crouch>.5})){s=true;p.by=g;break}p.seen=clamp((p.seen||0)+(s?.2:-.08));if(p.seen>=1){alarm('seen',p);break}}}
 for(const p of A)if(p.way&&t>=p.go){if(!p.fired)p.path=p.way;p.way=null}
 for(const p of A)if(p.sent&&!p.fired){const k=PLAN[p.no].tr;if(k!=='first'&&t>=DAY.at[k])fire(p)}
 // a man whose job is done shoots at what he can already see
 if(!quiet&&!S.done)for(const p of A)if(p.fired&&!p.order&&!p.path.length&&!(p.d.blue>0)){const r=reach(p),ok=q=>!q.dead&&!q.inCar&&!q.gone&&dist(p,q)<r&&sees(p,q),q=ok(b)?b:foes().filter(ok).sort((m,n)=>dist(p,m)-dist(p,n))[0];if(q)p.order={who:q,idle:true}}
 // him: his own day, or running for his life
 if(!b.dead){
  if(!b.inCar){if(b.scripted){if(t>=DAY.car&&c.alive)enterCar(b,2.8)}
   else if(!b.down){const foot=TARGET[who].foot,live=!foot&&c.alive&&c.burn<0,g=foot||(live?{x:-7.5,z:-129.2}:{x:8,z:-130});if(!b.path.length){if(dist(b,g)<1.3){if(live)enterCar(b,2.6);else{b.gone=true;lose(foot?'He slipped away':'He got inside')}}else b.path=city.path(b,g)}if(b.live!==live){b.live=live;b.path=city.path(b,g)}}}
  else if(c.alive){if(!c.route&&S.t>b.go){c.route=[[-9.4,-125.6],[-6.2,-122.6],[-2.4,-124.8],[-1.2,-132],[-.6,-150],[-.3,-168],[5,-184]];c.flee=true;c.v=1;city.moving=c;sound.play('tyres');sound.play('engine');note('He drives off')}if(c.route&&drive(c,dt)||c.z<-181)lose('He got away')
   for(const p of A)if(p.order?.who===b)p.order={obj:c}}}
 if(!A.some(p=>p.sent)&&!S.done)lose('All your men are dead')
 // point at the colour that would help, once each
 if(!quiet&&!S.done&&!S.over&&S.clock-S.alarm>.8){const w=TARGET[who].teach,c=w&&!taught.has(w)?(w!=='blue'||A.some(p=>p.hp<80)?w:''):need();if(c&&!S.cued[c]&&!A.some(p=>p.d[c]>0)){S.cued[c]=S.t;cue(c,{gold:'They’re shooting wide! Tap Aim: they shoot straight, and further.',red:'He’s running! Tap Speed: they run twice as fast.',blue:'They’re being cut down! Tap Cover: they hide and fight back.'}[c])}}
 if(!S.card&&(S.over&&S.t-S.over>1.6||S.done&&S.t-S.doneT>(S.fuel?7:2.1)))card(S.done)}
// which colour would help right now? Used to teach each one, and to test the balance
function need(){const A=agents(),b=S.boss,c=city.getaway,q=b.inCar?c:b,hit=A.filter(p=>S.t-(p.hitT||-9)<1.6).length,awake=foes().filter(f=>!f.boss&&A.some(p=>dist(p,f)<20)).length;if(!A.length)return '';if(awake>1&&hit&&A.reduce((n,p)=>n+p.hp,0)<A.length*75)return 'blue'
 if(TARGET[who].foot&&!b.scripted&&A.every(p=>dist(p,b)>7))return 'red'
 const base=p=>WEP[p.weapon].range,d=p=>dist(p,q),seen=A.filter(p=>d(p)<base(p)*2.2&&city.clear(p,q));if(!seen.length||b.path.length&&A.every(p=>d(p)>base(p)))return A.some(p=>d(p)>6)?'red':'gold';return 'gold'}
function enterCar(b,wait){b.inCar=true;b.scripted=false;b.rig.root.visible=false;b.go=S.t+wait;b.x=city.getaway.x;b.z=city.getaway.z;note('He is in the car')}
const SHORT={gold:'Shooting wide. Tap Aim!',red:'He’s running. Tap Speed!',blue:'Under fire. Tap Cover!'}
// the first time a colour would help, the world stops until it is tapped. After that, a word and a slow second
function cue(c,s){show(c,false);const b=$(c);b.classList.add('pulse');sound.play('show');if(!taught.has(c)){S.freeze=c;hint('');coach(s,c);return}hint(SHORT[c],c,2.6);S.slow=max(S.slow,.6);setTimeout(()=>b.classList.remove('pulse'),4500)}
function coach(s,c){$('coach').classList.toggle('on',!!s);const l=$('lamp');l.style.opacity=s?1:0;if(!s)return;$('csay').textContent=s;const r=$(c).getBoundingClientRect(),w=$(c).offsetWidth/2+10,x=r.x+r.width/2,y=r.y+r.height/2;Object.assign(l.style,{left:x-w+'px',top:y-w+'px',width:w*2+'px',height:w*2+'px'})}
function ride(){const c=city.car(2.6,-76.5,PI,'#1a1820','#1a1820',true);c.hp=150;S.ride2=c;return c}
function drive(c,dt){const n=c.route[0];if(!n){c.v=0;return true}const dx=n[0]-c.x,dz=n[1]-c.z,d=hyp(dx,dz);c.v=min(c.v+7*dt,14);if(d<c.v*dt+.35)c.route.shift();const a=atan2(dx,dz);c.ry+=clamp(angTo(c.ry,a),-3.6*dt,3.6*dt);c.x+=dx/d*c.v*dt;c.z+=dz/d*c.v*dt;c.roll=clamp(angTo(c.ry,a)*.25,-.1,.1);if(c.v>4&&abs(angTo(c.ry,a))>.15)BT.lobe(S.t,c.x-sin(c.ry)*2.2,.2,c.z-cos(c.ry)*2.2,0,.4,0,.7,.2,.7,.4,3,0xe8dce0);for(const q of peds)if(q.st!=='dead'&&hyp(q.x-c.x,q.z-c.z)<1.7&&c.v>5)killPed(q,sin(c.ry),cos(c.ry),9,6);S.boss.x=c.x;S.boss.z=c.z;city.setCar(c);city.box(c);return false}
function targetDead(p){if(S.over)return;S.done=true;note('He is dead');document.body.classList.add('cine');S.doneT=S.t;hint('');S.slow=1.2;S.deep=true;S.cine={who:p,W:cam.aspect<1?6.4:12,until:S.t+60,fast:9,low:1};flash(.35);if(S.alarm===undefined)alarm('shot')}
function chain(){}
function card(win){S.card=true;hint('');coach();document.body.classList.add('over');$('eh').textContent=win?'He’s dead.':S.why==='All your men are dead'?'All dead.':'He’s gone.'
 {const L=S.log,f=re=>L.find(l=>re.test(l[1])),R=[],put=(l,t)=>l&&R.push([l[0],t||l[1]]);put(f(/is seen/));put(f(/fires/),'They open fire');put(f(/in the car/),'He reaches his car');put(L[L.length-1]);const tip=win?'':S.why==='All your men are dead'?'Tap Cover when they’re under fire.':TARGET[who].foot?'He outruns them. Tap Speed.':'Tap Aim early. They miss without it.';
 $('es').innerHTML=R.slice(-3).map(r=>`<dt>${r[1]}</dt><dd>${clock(r[0])}</dd>`).join('')+`<dt class="sum">${win?`Agents lost ${S.lost} · Bystanders ${S.civ}`:tip}</dt>`;}S.win=win;if(win){dead.add(who);keep()}
 $('again').textContent=win?'Next target':'Send them again';$('again').onclick=()=>{if(win)return aimFor(who+1);const l=lastPlan;aimFor(who);lastPlan=l;V.intro=0;send()};$('end').classList.add('on');try{window.kgEvent&&kgEvent(win?'win':'fail',TARGET[who].name)}catch(e){}}
$('tomenu').onclick=()=>aimFor(who);$('bmenu').onclick=()=>{if(S.stage==='go'&&!S.card)aimFor(who)}
// ways in, per target: [x, z, when he sets off, fires first?] for 17 pistol, 41 minigun, 63 rocket, 88 rifle
const PLANS=[[{"at":"paper","m":[[7.4,-104.5,6.6,1],[-2.4,-120.6,3,0],[8,-92,13.6,0],[7.4,-100.6,11.5,1]]},{"at":"paper","m":[[7.4,-106.3,9.2,0],[-3.8,-114.5,7.2,0],[7.6,-98.1,6.5,1],[7.2,-111.5,5.9,1]]},{"at":"paper","m":[[7.4,-98.1,9,1],[6.3,-120.4,5.9,0],[8,-86.5,16.3,0],[7.4,-100.6,11.5,0]]},{"at":"paper","m":[[6.6,-102.1,10.2,1],[-8,-114.7,8,0],[7.4,-98.7,7.8,0],[7.4,-112.6,8.9,1]]},{"at":"paper","m":[[0.2,-108.1,7.3,1],[7.4,-111.6,7.6,0],[7.4,-109.4,8.6,0],[7.4,-101.7,12.3,0]]},{"at":"paper","m":[[7.3,-100.9,8.8,0],[0.9,-110.9,5.8,0],[7.4,-103.4,8.5,1],[0.2,-113,4.4,0]]},{"at":"paper","m":[[7.4,-102.7,11.2,1],[3.8,-88.6,14.4,0],[6.8,-91.4,14,0],[6.5,-131.7,6.3,0]]}],[{"at":"lunch","m":[[-3.1,-100,15.1,1],[-8,-112.2,14.3,0],[5.5,-114.4,8.4,0],[7.4,-116.2,9.7,0]]},{"at":"lunch","m":[[-8,-98.4,16.9,1],[-1.2,-92.9,19.5,0],[-0.6,-122.8,11.5,0],[-2.7,-114.6,11.4,1]]},{"at":"lunch","m":[[-8,-105.7,16.1,0],[5.6,-88.4,18.1,0],[-1.4,-81.2,19.3,1],[-8,-120.8,7.4,0]]},{"at":"lunch","m":[[-8,-98.4,16.9,0],[-8,-91.5,21.6,0],[7.4,-114.6,8.5,1],[-8,-78,22.3,1]]},{"at":"lunch","m":[[-8,-106.9,15.4,0],[-8,-97.4,20.1,0],[-8,-86.4,21,0],[-8,-123.8,7.5,1]]},{"at":"lunch","m":[[-7.8,-105.1,13.8,0],[-4,-91.9,20.6,1],[-8,-82.2,18.1,0],[7.4,-106.4,11.6,1]]},{"at":"lunch","m":[[-8,-103.4,13.5,0],[-5.1,-92.3,19.7,0],[4.1,-103.4,14.6,1],[-8,-88.9,16,1]]}],[{"at":"lunch","m":[[-8,-107.9,25.5,1],[-8,-118.7,22,0],[7.6,-98,24.9,0],[-8,-79.6,35.6,0]]},{"at":"paper","m":[[5.7,-113.2,8.8,1],[-0.8,-111.6,11.3,0],[7.4,-103,11.6,1],[5.4,-93.6,12,0]]},{"at":"paper","m":[[0.8,-106.7,11.1,0],[-2.8,-116.3,4.5,0],[6.8,-90.7,13.5,0],[-8,-109.1,6,1]]},{"at":"paper","m":[[0.9,-107.8,11.7,0],[-5.7,-115,4.6,0],[7,-91.7,15.5,1],[7.4,-132.3,7.4,1]]},{"at":"lunch","m":[[-0.8,-97.1,31.8,0],[8,-93.5,30.4,1],[1.6,-119.7,22,1],[-8,-116.9,22,0]]},{"at":"paper","m":[[3.6,-112.3,5.5,1],[-5.7,-115,4.6,0],[6.7,-124.4,4.6,0],[8,-92.9,11.7,0]]},{"at":"paper","m":[[5.7,-113.2,8.8,0],[-0.9,-111.1,10.9,0],[7,-80.5,14,1],[3.8,-79.7,15.3,0]]}],[{"at":"paper","m":[[7.8,-98.1,9.5,0],[6.8,-90.9,13,1],[8,-92.5,15.6,1],[5.6,-89.6,14.3,0]]},{"at":"lunch","m":[[-8,-101.1,31.2,0],[-4.4,-87.5,34.6,0],[0.4,-98.1,26.4,1],[1.2,-80.1,36.3,0]]},{"at":"lunch","m":[[-8,-95.8,31.8,0],[-8,-84.9,34,1],[8,-88.7,30.9,0],[7.3,-98.1,25.4,0]]},{"at":"paper","m":[[0.7,-108.9,10.6,0],[8,-88.1,15.6,0],[3.8,-87.5,14.6,1],[1.1,-85.5,13.2,1]]},{"at":"lunch","m":[[-7.8,-108.3,24.2,1],[-8,-84.8,30.2,0],[-8,-81.3,30,0],[7.6,-95.6,27.3,0]]},{"at":"paper","m":[[8,-109.6,5.7,0],[6.8,-90.9,13,1],[8,-85.9,16.9,0],[-6.3,-109.9,5,0]]},{"at":"paper","m":[[8,-109.6,5.7,0],[-3.4,-107.7,10.7,1],[7.7,-80.7,17.7,1],[7.5,-93.5,11.8,0]]}]]
const rq=new T.Quaternion(),rv=new T.Vector3(),rp=new T.Vector3(),FZ=new T.Vector3(0,0,1)
// ---------- rings, lines, glows
function draw(dt){
 marks.begin(S.t);ghosts.begin();guns.begin();const pv=S.preview;for(const r of rockets){rq.setFromUnitVectors(FZ,rv.set(r.vx,r.vy,r.vz).normalize());guns.put('shell',rp.set(r.x,r.y,r.z),rq,1.5)}
 // what holds everybody to the ground: a soft dark patch under each man and each car
 const SH=[.09,.05,.17];for(const p of P)if(!p.inCar&&!p.gone&&abs(p.z-V.z)<44&&p.y<1)p.down||p.dead?marks.disc(p.x-sin(p.yaw)*.9,p.z-cos(p.yaw)*.9,1.05,SH,.42,.03):marks.disc(p.x,p.z,.62,SH,.62,.03);for(const q of peds)if(q.st!=='gone'&&abs(q.z-V.z)<42&&q.y<.6)marks.disc(q.x,q.z,.52,SH,.55,.03);for(const c of city.cars)if(c.y<.4&&abs(c.z-V.z)<48)marks.put(c.x,.045,c.z,c.ry,1.42,3.25,7,0,...SH,.72)
 for(const p of P){if(p.inCar)continue;const far=abs(p.z-V.z)>48||!!p.gone;if(!far||!p.rest){if(!(p.dead&&p.rest&&p.still)){p.rig.update(dt,p.gold===undefined?Object.assign(p,{gold:0}):p);p.still=p.dead&&p.rest&&S.t-p.downT>2.5}}p.rig.root.visible=!far;p.rig.close(V.intro>.75);if(far)continue
  if(!p.dead){guns.put(p.weapon,p.rig.gun.p,p.rig.gun.q,p.weapon==='pistol'?lerp(1.5,1,V.intro):1.25)}else if(p.rest)guns.put(p.weapon,{x:p.x+.8,y:.12,z:p.z+.3,isVector3:true},p.rig.gun.q)
  if(p.dead)continue;const h=p.rig.head
  if(p.team===0){const me=S.sel<0||S.sel===p.no,c=p.d.red>0?COL.red:p.d.gold>0?COL.gold:p.d.blue>0?COL.blue:p.crash>0?COL.grey:COL.white,wob=p.crash>0?sin(S.t*22)*.07:0;if(!p.down&&S.stage)marks.ring(p.x+wob,p.z,.78,p.d.red>0||p.d.gold>0||p.d.blue>0?.13:.075,c,.95)
   let k=0;for(const n of ['red','gold','blue'])if(p.d[n]>0)marks.arc(p.x,p.z,.98+.2*k++,p.d[n]/p.dur[n],COL[n],1)
   if(S.t-(p.pop||-9)<.5){const u=(S.t-p.pop)/.5;marks.ring(p.x,p.z,.8+u*3.2,.35*(1-u),COL[p.popC],1-u,.1)}}
  else{const c=COL.foe;if(p.boss){const b=.10*sin(S.t*4.5);ghosts.put(h.x,h.y+1.0+b,h.z,.46,.46,2,14,COL.foe,1);marks.ring(p.x,p.z,1.02,.13,[.12,.05,.14],.5);marks.arc(p.x,p.z,1.02,max(.02,p.hp/p.max),c,1)}else if(S.stage==='go')marks.ring(p.x,p.z,.62,.07,c,.85);if(p.d.red>0)marks.arc(p.x,p.z,.84,p.d.red/p.dur.red,COL.red,1)}
  // red: he leaves himself behind
  if(p.d.red>0&&!p.down){p.trail-=dt;p.tr||=[];if(p.trail<=0){p.trail=.035;p.tr.push([p.x,p.z,S.t]);if(p.tr.length>9)p.tr.shift()}for(const [x,z,t] of p.tr){const u=1-(S.t-t)/.34;if(u>0&&hyp(x-p.x,z-p.z)>.35)ghosts.put(x,1.2,z,.62,1.32,0,-.4,COL.red,.42*u)}}
  if(p.d.blue>0){const fx=sin(p.yaw)*.16,fz=cos(p.yaw)*.16;ghosts.put(h.x+fx,h.y-.05,h.z+fz,.85,.6,1,.6,[.25,.55,1],1);ghosts.put(h.x+fx,h.y-.05,h.z+fz,.34,.16,1,.7,[.85,.95,1],1)}
  // gold: how far he reaches, and what he is pointing at
  const gp=pv==='gold'&&p.team===0&&(S.sel<0||S.sel===p.no);if(p.team===0&&(p.d.gold>0||gp)){const u=gp?1:ease((p.dur.gold-p.d.gold)*1.4),r=WEP[p.weapon].range*lerp(1,2.3,u);if(gp||p.dur.gold-p.d.gold<1.1)marks.ring(p.x,p.z,r,.07,COL.gold,gp?.8:.8*(1.1-(p.dur.gold-p.d.gold)),.08,gp);if(p.d.gold>0){const q=p.order&&p.order.who;if(q&&!q.inCar&&!q.dead&&dist(p,q)<r)marks.line(p.x,p.z,q.x,q.z,.035,COL.gold,.55)}}
  if(pv==='red'&&p.team===0){marks.ring(p.x,p.z,4.1,.1,COL.white,.7,.08,true);marks.ring(p.x,p.z,8.2,.14,COL.red,.9,.08,true)}
  if(pv==='blue'&&p.team===0){const f=foes().sort((a,b)=>dist(p,a)-dist(p,b))[0];const c=f?findCover(p,f,foes()):null;if(c){marks.ring(c.x,c.z,.7,.12,COL.blue,1,.08,true);marks.line(p.x,p.z,c.x,c.z,.08,COL.blue,.9)}if(f)marks.line(p.x,p.z,f.x,f.z,.05,COL.blue,.6)}
  if(p.order&&p.team===0&&!p.down){const o=p.order.who||p.order.obj;if(!p.order.obj?.bits)0;if(p.order.who&&dist(p,o)>reach(p)&&S.t-(p.orderT||0)<1.3)marks.ring(p.x,p.z,reach(p),.09,COL.white,.65,.08,true)}}
 if(S.stage==='go'&&!S.done)overlay()
 if(S.tap&&S.t-S.tap.t<.4){const u=(S.t-S.tap.t)/.4;marks.ring(S.tap.x,S.tap.z,.25+u*.7,.12*(1-u)+.03,COL.white,1-u)}
 marks.end();ghosts.end();guns.end()}
// cones, his way, their ways, and the line of each shot
function overlay(){
 const men=agents().map(p=>({x:p.x,z:p.z,w:p.weapon,low:p.crouch>.5}))
 if(S.alarm===undefined)S.guards.forEach(g=>{if(g.dead||g.gone||g.down)return;const hot=men.some(m=>spots(g,m)),r=g.roof?25:13,x=g.roof?-8.3:g.x;marks.put(x,.05,g.z,g.yaw,r,r,6,g.roof?.4:CONE,hot?1:.95,hot?.05:.12,hot?.15:.22,hot?.6:.36);if(!g.roof)marks.put(g.x,.055,g.z,g.yaw,5.5,5.5,6,CONE,1,.2,.25,hot?.4:.2)})
 for(const p of agents())if(p.seen>.05&&S.alarm===undefined)marks.arc(p.x,p.z,1.35,p.seen,COL.foe,1)}
// ---------- one step of the world
function sim(dt){
 S.t+=dt;boom.begin(S.t,cam,{d:V.d,x:-V.z,y:-V.x});blood.time.value=S.t
 for(let i=later.length-1;i>=0;i--)if(later[i].t<=S.t){const f=later.splice(i,1)[0].f;f()}
 if(S.stage)lesson(dt);for(const p of P)step(p,dt)
 for(let i=rockets.length-1;i>=0;i--){const r=rockets[i];r.t+=dt;const l=hyp(r.vx,r.vz)*dt,ux=r.vx*dt/l,uz=r.vz*dt/l;let end=r.t>=r.life,o=null;const h=city.ray(r.x,r.z,ux,uz,l+.2,min(r.y,1.9),0);if(h.o&&!(r.t<.12&&h.o.h<2)){end=true;o=h.o;r.x+=ux*h.t;r.z+=uz*h.t}else{r.x+=r.vx*dt;r.z+=r.vz*dt;r.y+=r.vy*dt}for(const q of P)if(!q.dead&&q.team!==r.own.team&&!q.inCar&&abs(q.y+1-r.y)<2&&dist(q,r)<1)end=true
  BT.star(S.t,r.x-ux*.42,r.y,r.z-uz*.42,.42,.05,0xffb040,.3);BT.lobe(S.t,r.x-ux*.5,r.y,r.z-uz*.5,rnd(-.3,.3),.3,rnd(-.3,.3),rnd(.45,.75),.10,rnd(.20,.34),.3,3,0xbfaeae,.12);if(end){rockets.splice(i,1);burst(r.x,max(.3,r.y),r.z,o)}}
 for(const c of city.cars){if(c.y>0||c.vy>0){c.vy-=13*dt;c.y+=c.vy*dt;c.roll+=c.spin*dt;if(c.y<=0){c.y=0;c.vy=0;c.roll=Math.round(c.roll/PI)*PI*0+(abs(c.roll)>1.6?PI:0);if(c.roll>3)c.y=0;c.pitch=.05;sound.play('clang',.7);BT.skirt(S.t,c.x,c.z,8,1.5,4,.7,1)}city.setCar(c);if(c.roll>3&&c.y===0){c.mesh.position.y=1.5}}if(c.burn>0)boom.fire(c.x,.7,c.z,c.alive?.3:.62,S.t-c.burn,c.alive?99:30,abs(c.z*3|0));if(c.alive&&c.burn>0&&S.t-c.burn>2.6)hitCar(c,99)}
 for(const b of city.B){if(b.pile)b.pile.scale.y=clamp((S.t-b.pileT-.5)/1.3,.01,1);if(b.fires&&!b.down)for(const f of b.fires.slice(-3))boom.fire(f[0],f[1],f[2],.38,S.t-f[3],16,f[4])}
 for(const f of S.fires)if(S.t>f[3])boom.fire(f[0],f[1],f[2],f[4],S.t-f[3],f[5],f[6])
 walkers(dt);boom.end()}
let last=0,acc=0,fr=0,ft=0,_=0;const perf=Q.has('perf');if(perf)$('perf').style.display='block'
function tick(rdt){// one picture
 if(V.intro>0&&S.stage)V.intro=max(0,V.intro-rdt/1.7)
 let k=1;if(S.slow>0){S.slow-=rdt;k=S.deep?.22:.35;if(S.slow<=0)S.deep=false}if(S.preview)k=.12;if(S.freeze)k=.0001;let dt=rdt*k*(S.ff&&S.stage==='go'&&S.alarm===undefined&&!S.preview?3:1);const n=max(1,Math.ceil(dt/.034));S.k=k;for(let i=0;i<n;i++)sim(dt/n);camera(dt,rdt);draw(dt)
 fl=max(0,fl-rdt*2.4);$('flash').style.opacity=fl;S.hurt=max(0,S.hurt-rdt*1.4);$('hurt').style.opacity=S.hurt*.8;sound.heat(S.heat);ui(rdt)
 R.info.reset();R.render(scene,cam)}
function ui(rdt){for(const c of ['red','gold','blue']){const A=chosen(),b=$(c);let u=0,w=false;for(const p of A){u=max(u,p.d[c]>0?p.d[c]/p.dur[c]:0);w=w||p.crash>0}b.style.setProperty('--u',u);b.classList.toggle('weak',w&&u===0)}for(const p of P)if(p.face){const u=p.hp/p.max,e=p.face.lastChild;e.style.width=u*100+'%';e.style.background=u>.6?'#1fa35c':u>.3?'#f0a51e':'#e8262c'}}
function frame(t){requestAnimationFrame(frame);if(window.__hold)return;const rdt=min(.05,(t-last)/1000||.016);const raw=t-last;last=t;tick(rdt);fr++;ft+=raw
 // slow machine: first draw shadows every other frame, then fewer pixels, then a smaller shadow map
 if(low)R.shadowMap.needsUpdate=(odd=!odd)
 if(fr>=30){const ms=ft/fr;if(++win>1&&ms>21&&ms<300){if(!low){low=true;R.shadowMap.autoUpdate=false}else if(PR>1.05){PR=max(1,PR*.78);R.setPixelRatio(PR);size()}if(PR<1.5&&sun.shadow.mapSize.x>1024){sun.shadow.mapSize.set(1024,1024);sun.shadow.map?.dispose();sun.shadow.map=null;R.shadowMap.needsUpdate=true}}
  if(perf)$('perf').textContent=`${(1000/ms).toFixed(0)} fps  ${ms.toFixed(1)} ms\n${R.info.render.calls} calls  ${(R.info.render.triangles/1000).toFixed(0)}k tris\nscale ${PR.toFixed(2)}${low?' low':''}`;fr=ft=0}}
let low=false,odd=false,win=0
function size(){const w=innerWidth,h=innerHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}addEventListener('resize',size)
// ---------- fingers, mouse and keys
const v3=new T.Vector3(),ray=new T.Raycaster(),scr=(x,y,z)=>{v3.set(x,y,z).project(cam);return [(v3.x+1)/2*innerWidth,(1-v3.y)/2*innerHeight]}
const pt=new Map();let g0=null
CV.addEventListener('pointerdown',e=>{CV.setPointerCapture?.(e.pointerId);pt.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,t:performance.now()});if(pt.size===2){const [a,b]=[...pt.values()];g0={d:hyp(a.x-b.x,a.y-b.y),a:atan2(a.y-b.y,a.x-b.x),z:V.zoom,done:false};a.no=b.no=true}})
CV.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;if(pt.size===2&&g0){const [a,b]=[...pt.values()];V.zoom=clamp(g0.z*g0.d/max(20,hyp(a.x-b.x,a.y-b.y)),.7,1.7);const t=angTo(g0.a,atan2(a.y-b.y,a.x-b.x));if(!g0.done&&abs(t)>.5){V.azT+=t>0?-PI/2:PI/2;g0.done=true}}})
const lift=e=>{const p=pt.get(e.pointerId);pt.delete(e.pointerId);if(pt.size<2)g0=null;if(e.type==='pointerup'&&p&&!p.no&&S.stage==='pick'&&abs(p.x-p.x0)>50){sound.play('tap');aimFor(who+(p.x<p.x0?1:-1))}};CV.addEventListener('pointerup',lift);CV.addEventListener('pointercancel',lift)
CV.addEventListener('wheel',e=>{V.zoom=clamp(V.zoom*(1+Math.sign(e.deltaY)*.08),.7,1.7)},{passive:true});addEventListener('contextmenu',e=>e.preventDefault());addEventListener('gesturestart',e=>e.preventDefault())
// a tap takes a dose; a hold shows what it would do, and lets go without taking it
const holdOn=c=>{const b=$(c);if(S.stage!=='go'||S.freeze&&S.freeze!==c||!b.classList.contains('show')||S.card)return;b.classList.add('down');b.t=performance.now();b.h=setTimeout(()=>{S.preview=S.freeze?null:c;S.used[c]||b.classList.add('pulse')},260)},holdOff=(c,ok)=>{const b=$(c);if(!b.classList.contains('down'))return;b.classList.remove('down');clearTimeout(b.h);const was=S.preview===c;S.preview=null;if(ok&&!was)take(c)}
for(const c of ['red','gold','blue']){const b=$(c);b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture?.(e.pointerId);holdOn(c)});b.addEventListener('pointerup',()=>holdOff(c,true));b.addEventListener('pointercancel',()=>holdOff(c,false))}
const KEY={z:'red',x:'gold',c:'blue'};addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(e.repeat)return;if(k==='enter'||k===' '){if($('title').classList.contains('on'))begin();else if($('end').classList.contains('on'))$('again').click();else $('send').click();return}if(S.stage==='pick'&&/^arrow(left|right)$/.test(k)){aimFor(who+(k==='arrowright'?1:-1));return}if(KEY[k])holdOn(KEY[k]);if(k==='q')V.azT-=PI/2;if(k==='e')V.azT+=PI/2;if(k==='+'||k==='=')V.zoom=clamp(V.zoom*.9,.7,1.7);if(k==='-')V.zoom=clamp(V.zoom*1.1,.7,1.7)});addEventListener('keyup',e=>{const k=KEY[e.key.toLowerCase()];if(k)holdOff(k,true)})
$('bsound').onclick=()=>{sound.mute(sound.on);$('bsound').classList.toggle('off',!sound.on)};$('bblood').onclick=()=>{bloodOn=!bloodOn;blood.on=bloodOn;blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);try{localStorage.bf_blood=bloodOn?'1':'0'}catch(e){}}
blood.mesh.visible=bloodOn;$('bblood').classList.toggle('off',!bloodOn);document.addEventListener('visibilitychange',()=>sound.pause(document.hidden))
function begin(){$('title').classList.remove('on');sound.start();aimFor(who)}
$('begin').onclick=begin
size();loadPeople(window.MAN).then(()=>{aimFor(who);if(Q.has('plan'))V.intro=0,V.z=-118;else{S.stage='';hint('');document.body.className='';$('title').classList.add('on');const p=P[0];p.x=0;p.z=0;p.yaw=PI+.42;p.crouch=0}
 R.compile(scene,cam);tick(.016);$('wait').remove();requestAnimationFrame(frame);window.__ready=1}).catch(e=>{setTimeout(()=>{throw e})})
if(Q.has('dev'))window.BF={scene,get S(){return S},get P(){return P},get city(){return city},get DAY(){return DAY},get scan(){return scan},get who(){return who},PLAN,PLANS,TARGET,DULL,need,taught,V,R,tick,scr,agents,foes,take,reset,launch,send,orders,aimFor,rescan,routeOf,whenOf,himAt,WEP,PACE,startOf,sound,reseed}
