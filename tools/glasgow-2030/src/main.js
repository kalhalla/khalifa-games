import * as THREE from 'three';
import * as G from './world.js';
import {Battle,SUP,LEN,OBJ} from './sim.js';
import {buildCity,setDamage,cityTick,clearCity,miniMap,U,nearU,nearShow} from './city.js';
import {initDebris,flushDebris,clearDebris} from './debris.js';
import {clock,quality,initFx,tickFx,snowMat,fogU,resetFx} from './fx.js';
import {Troops,keyMeshes} from './troops.js';
import * as S from './sound.js';
const $=s=>document.querySelector(s),clamp=(v,a,b)=>v<a?a:v>b?b:v,kg=(n,d)=>{try{window.kgEvent?window.kgEvent(n,d):setTimeout(()=>window.kgEvent&&window.kgEvent(n,d),2500);}catch(e){}}; // the site's counter takes text of up to 24 characters, letters digits . _ : - only
const Q=new URLSearchParams(location.search);
let R,scene,cam,sun,hemi,sky,tr,B=null,mode='load',speed=1,paused=false,muted=false,skill='normal',seed=1;
const C={x:0,z:0,d:1100,yaw:0,tx:0,tz:0,td:1100,ty:0,shake:0};let Fb=38,clk=0,touch=0,soft=false,AU={on:true,until:0,ph:'',seen:{},mis:-99};try{AU.on=localStorage.getItem('gl_auto')!=='0';}catch(e){}
let W=1,H=1,dpr=1,sel=[],arm=null,log=[],pings=[],T0=0,low=false;
const ov=$('#ov'),ox=ov.getContext('2d'),mm=$('#mini'),mx=mm.getContext('2d');
try{const c=document.createElement('canvas');if(!c.getContext('webgl2'))throw 0;}catch(e){$('#load').innerHTML='<p>This browser could not start 3D graphics.</p>';throw new Error('no webgl2');}
init();
async function init(){
 R=new THREE.WebGLRenderer({canvas:$('#gl'),antialias:devicePixelRatio<2,powerPreference:'high-performance'});R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;
 scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(38,1,4,9000);scene.fog=new THREE.Fog(0xb9c4d2,800,4000);scene.background=new THREE.Color(0xb9c4d2);
 sun=new THREE.DirectionalLight(0xffe6c8,2.6);sun.castShadow=true;const ss=innerWidth<700?1536:2048;sun.shadow.mapSize.set(ss,ss);sun.shadow.bias=-.0006;sun.shadow.normalBias=1.2;scene.add(sun,sun.target);hemi=new THREE.HemisphereLight(0xbfd2ee,0x8d8a88,1.5);scene.add(hemi);
 sky=new THREE.Mesh(new THREE.SphereGeometry(7000,24,12),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(a,b,smoothstep(.0,.5,h)),1.);\n#include <colorspace_fragment>\n}'}));sky.renderOrder=-1;scene.add(sky);
 const bar=v=>{$('#bar i').style.width=(v*100)+'%';};bar(.1);await new Promise(r=>setTimeout(r,30));
 await buildCity(scene,R.capabilities.getMaxAnisotropy(),bar);initFx(scene,U.noise);initDebris(scene,clock);tr=new Troops(scene,U.time);keyMeshes(tr);size();addEventListener('resize',size);
 controls();menu();look(.16);C.x=C.tx=G.px(1500,1500)[0];C.z=C.tz=G.px(1500,1500)[1];C.d=C.td=1900;
 B=new Battle(5,'normal');mode='menu';$('#load').hidden=true;$('#menu').hidden=false;requestAnimationFrame(loop);
 window.__g={tr,AU,near:(x,z,r)=>{const o=[];G.near(x,z,r,(b,q)=>o.push([q,b]));return o.sort((a,b)=>a[0]-b[0]).map(a=>a[1]);},get B(){return B;},C,begin,set sel(v){sel=v;card();},get sel(){return sel;},R,scene,cam,step:n=>{for(let i=0;i<n;i++)tickSim(.1);},setMode:m=>mode=m,setSpeed:v=>speed=v,end};
 if(Q.has('auto'))begin();
}
function size(){W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio||1,low?1.25:2);R.setPixelRatio(dpr);R.setSize(W,H,false);cam.aspect=W/H;Fb=W<H?46:38;cam.fov=Fb;cam.updateProjectionMatrix();const d=Math.min(devicePixelRatio||1,2);ov.width=W*d;ov.height=H*d;ox.setTransform(d,0,0,d,0,0);if(snowMat)snowMat.uniforms.px.value=dpr;mm.width=mm.clientWidth*d;mm.height=mm.clientHeight*d;}
// light over the day: first light, a low white noon, dusk
const col=(a,b,t)=>new THREE.Color(a).lerp(new THREE.Color(b),t);
function look(t){const k=t<.5?t*2:2-t*2,e=Math.sin(k*1.45)*1,az=(-52+t*104)*Math.PI/180,el=(17+e*11)*Math.PI/180;
 look.dir=new THREE.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
 const dusk=clamp((t-.72)/.28,0,1),dawn=clamp(1-t/.22,0,1),warm=Math.max(dusk,dawn*.8);
 sun.color=col(0xfff0dc,dusk>dawn?0xff9a58:0xffdcb4,warm);sun.intensity=4.3-1.9*dusk-.3*dawn;hemi.color=col(0xc3d4ec,0x7f93bd,Math.max(dusk*.9,dawn*.5));hemi.groundColor=col(0x8f8d8c,0x4a4a58,dusk);hemi.intensity=1.5-.5*dusk+.1*dawn;
 const f=col(0xa3aebd,dusk>dawn?0x7d86a2:0xb9b4be,warm);scene.fog.color.copy(f);scene.background.copy(f);sky.material.uniforms.a.value.copy(f);sky.material.uniforms.b.value.copy(col(0x7688a3,dusk>dawn?0x39466b:0x6d7ea0,warm));fogU.col.value.copy(f);}
function begin(){seed=Q.has('seed')?+Q.get('seed'):Math.random()*1e9|0;B=new Battle(seed,skill);tr.reset(B);clearCity();resetFx();clearDebris();AU.until=0;AU.ph='';AU.seen={};touch=clk-2;sel=[];arm=null;log=[];pings=[];speed=1;paused=false;mode='play';S.start();
 document.body.className='play';$('#menu').hidden=true;$('#over').hidden=true;$('#pause').hidden=true;const [x,z]=G.px(1850,900);C.tx=x;C.tz=z;C.td=W<H?1500:1250;C.ty=0;C.yaw=.5;C.d=3400;setDamage(B.dmg);card();sup();
 say({txt:'Hold the east end until dusk. Tap a unit, then tap the ground.',lv:1});kg('glasgow_start',skill);$('#spd').textContent='1×';}
function end(){const o=B.over,l=B.lost;mode='over';sel=[];arm=null;document.body.className='';$('#over').hidden=false;$('#og').textContent=o.grade;$('#og').className=o.win?'w':'l';$('#ow').textContent=o.why;
 const c=(v)=>v.toLocaleString('en-GB');$('#os').innerHTML=`<tr><th></th><th>Ours</th><th>Theirs</th></tr><tr><td>Soldiers lost</td><td>${c(l.uk.men)}</td><td>${c(l.ru.men)}</td></tr><tr><td>Vehicles and guns lost</td><td>${l.uk.veh}</td><td>${l.ru.veh}</td></tr><tr><td>Strength left</td><td>${Math.round(B.sA*100)}%</td><td>${Math.round(B.sB*100)}%</td></tr><tr><td>Districts held</td><td>${o.held} of 9</td><td>${9-o.held} of 9</td></tr><tr><td>Buildings wrecked</td><td colspan="2">${c(B.dmg.reduce((s,v)=>s+(v>.44?1:0),0))} of ${c(G.NB)}</td></tr>`;
 kg('glasgow_end',skill+'-'+(o.win?'win':'loss')+'-'+o.held+'-'+(o.t|0));}
// ---------------------------------------------------------------- words from the net
function say(e){const t=e.u?e.u.c+', '+e.u.b+' '+e.txt+(/[.!]$/.test(e.txt)?'':'.'):e.txt+(/[.!]$/.test(e.txt)?'':'.');log.push({t,lv:e.lv||0,at:performance.now(),x:e.x,z:e.z});if(log.length>40)log.shift();
 const d=document.createElement('button');d.className='m l'+(e.lv||0)+(e.u?.side?' r':'');d.textContent=t;if(e.x!==undefined)d.onclick=()=>fly(e.x,e.z);$('#log').append(d);while($('#log').children.length>(H<560?2:3))$('#log').firstChild.remove();setTimeout(()=>{d.classList.add('o');setTimeout(()=>d.remove(),600);},e.lv===2?8500:6500);S.radio(e.lv===2);}
function fly(x,z,d){C.tx=x;C.tz=z;C.td=d||Math.min(C.td,W<H?330:260);}
// ---------------------------------------------------------------- the action camera
// finds the hardest fighting, pushes in on it, holds, and pulls back out before a long move
function turnTo(ox,oz,x,z){const b=Math.atan2(ox,oz);let best=b,bs=1e9;for(const o of [.45,-.45,.85,-.85,0,1.35,-1.35]){const a=b+o,s=Math.sin(a),c=Math.cos(a);let q=Math.abs(Math.atan2(Math.sin(a-C.yaw),Math.cos(a-C.yaw)))*.22+Math.abs(o)*.25;for(const r of [7,14,21,29])q+=G.dens(x+s*r,z+c*r)*1.5;if(q<bs){bs=q;best=a;}}C.ty=C.yaw+Math.atan2(Math.sin(best-C.yaw),Math.cos(best-C.yaw));}
function frame(u){const g=u.tg&&u.tg.n>0?u.tg:null,p=W<H?1.3:1;if(!g)return [u.x,u.z,(u.T.veh?165:125)*p];const dx=g.x-u.x,dz=g.z-u.z,d=Math.hypot(dx,dz);if(d<170)return [u.x+dx*.5,u.z+dz*.5,Math.max(125,d*.75+60)*p];const k=Math.min(.35,(u.side?8:30)/d);return [u.x+dx*k,u.z+dz*k,(u.T.veh?170:130)*p];}
function direct(now){const was=soft;soft=false;if(!AU.on||mode!=='play'||paused||arm||now-touch<(sel.length?11:6)){AU.ph='';return;}
 const t=B.t;soft=AU.ph!=='';
 for(const s of B.shots)if((s.kind==='isk'||s.kind==='kal'||s.kind==='tos'&&s.i===0)&&!s.shot&&s.t1-t<3.2&&s.t1-t>1&&t-AU.mis>24){AU.mis=t;AU.ph='in';AU.u=null;soft=true;AU.until=now+(s.t1-t)/speed+4;C.tx=s.x;C.tz=s.z;C.td=W<H?430:330;turnTo(.3,1,s.x,s.z);return;}
 if(now<AU.until){if(AU.u){if(AU.u.n<=0){AU.until=Math.min(AU.until,now+2);AU.u=null;}else{const f=frame(AU.u);C.tx=f[0];C.tz=f[1];C.td=f[2]*(.94+.1*Math.max(0,(AU.until-now)/9));}}return;}
 let b=null,bs=.8;for(const u of B.units){if(u.n<=0||u.side&&u.seen<t-3)continue;const hot=(u.fire?1:0)+(t-u.hit<2?1.1:0);if(!hot)continue;
  let s=hot+(u.T.veh?1.1:0)+(u.tg&&u.tg.T.veh?.6:0)+(u.mv?.5:0)+Math.random()*.7;for(const h of B.helis)if(h.tg===u&&h.fire)s+=2;for(const q of B.units)if(q!==u&&q.fire&&Math.hypot(q.x-u.x,q.z-u.z)<170)s+=.35;
  const l=AU.seen[u.id];if(l!==undefined&&now-l<45)s-=2.2;if(s>bs){bs=s;b=u;}}
 if(!b){if(AU.ph==='in'){AU.ph='out';C.td=Math.max(C.td,W<H?1500:1200);}AU.until=now+1;return;}
 const f=frame(b),far=Math.hypot(f[0]-C.x,f[1]-C.z);
 if(AU.ph==='in'&&far>420){AU.ph='out';AU.u=null;AU.until=now+2.6;C.tx=(C.x+f[0])/2;C.tz=(C.z+f[1])/2;C.td=Math.min(2200,700+far*.6);soft=true;return;}
 soft=true;AU.ph='in';AU.u=b;AU.until=now+7.5+Math.random()*3;AU.seen[b.id]=now;C.tx=f[0];C.tz=f[1];C.td=f[2];const g=b.tg;if(g)turnTo((b.x-g.x)*(b.side?-1:1),(b.z-g.z)*(b.side?-1:1),f[0],f[1]);else turnTo(Math.sin(C.yaw),Math.cos(C.yaw),f[0],f[1]);}
function hands(){touch=clk;if(soft){soft=false;C.tx=C.x;C.tz=C.z;C.td=C.d;C.ty=C.yaw;}AU.ph='';AU.u=null;AU.until=0;}
// ---------------------------------------------------------------- the panel for chosen units
const TN={inf:'Infantry',para:'Paratroops',at:'Javelin team',cr3:'Challenger 3',boxer:'Boxer',ajax:'Ajax',mor:'81 mm mortars',archer:'Archer 155 mm',mlrs:'M270A2 launchers',ad:'Air defence',rinf:'Motor rifles',vdv:'Airborne',t90:'T-90M',t80:'T-80BVM',bmp3:'BMP-3',btr:'BTR-82A',tos:'TOS-1A'};
let cardT=0;
function card(){const c=$('#card');sel=sel.filter(u=>u.n>0);if(!sel.length){c.hidden=true;return;}c.hidden=false;const u=sel[0],n=sel.length;
 const s=sel.reduce((a,u)=>a+u.n/u.n0,0)/n,m=sel.reduce((a,u)=>a+u.mor,0)/n;
 $('#cn').textContent=n>1?(sel.every(q=>q.b===u.b)?u.b:n+' units'):u.c+', '+u.b;$('#ct').textContent=(n>1?n+' units':TN[u.type]+', '+u.n+' of '+u.n0)+' · '+state(u);
 $('#cs').style.width=s*100+'%';$('#cm').style.width=m+'%';$('#cm').className=m<35?'bad':m<60?'mid':'';
 const same=B.units.filter(q=>!q.side&&q.n>0&&q.b===u.b).length;$('#bb').disabled=same<2||n>=same;
 for(const b of document.querySelectorAll('#card [data-o]'))b.classList.toggle('on',(b.dataset.o==='dig'&&u.ord==='dig')||(b.dataset.o==='assault'&&asl));}
const state=u=>u.why&&u.st!=='broken'&&u.path.length?u.why:u.st==='broken'?'broken, falling back':u.sup>.62?'pinned down':u.tg?'in contact':u.path.length?(u.ord==='back'?'falling back':u.ord==='assault'?'assaulting':'moving'):u.dug>.75?'dug in':u.st==='dig'?'digging in':'holding';
let asl=false;
function sup(){const h=$('#sup');h.innerHTML='';Object.keys(SUP).forEach((k,i)=>{const s=SUP[k],b=document.createElement('button');b.dataset.k=k;b.innerHTML=`<svg viewBox="0 0 24 24">${IC[k]}</svg><b>${s.name}</b><i></i>`;b.onclick=()=>{if(paused&&0)return;arm=arm===k?null:k;supT();};h.append(b);});supT();}
const IC={arty:'<path d="M3 17h10M5 17a2 2 0 1 0 .1 0M10 13l10-7M7 14l5-1 2 3"/>',mort:'<path d="M5 20h14M8 20l6-13M14 7l-3-1.3M12 20l3-7"/>',gmlrs:'<path d="M4 20L16 8M8 20L20 8M16 8l1-4 3 4M4 14L12 6l1-3 2 3"/>',heli:'<path d="M3 6h16M11 6v3M6 9h8c3 0 4 2 4 5H9c-3 0-4-2-4-5M18 12l4-3M7 18h10"/>',fpv:'<path d="M8 12h8M6 8l4 4-4 4M18 8l-4 4 4 4"/><circle cx="5" cy="7" r="2.4"/><circle cx="19" cy="7" r="2.4"/><circle cx="5" cy="17" r="2.4"/><circle cx="19" cy="17" r="2.4"/>',recon:'<path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7"/><circle cx="12" cy="12" r="3"/>'};
function supT(){for(const b of $('#sup').children){const k=b.dataset.k,c=B.cd[k],q=B.batt(k);b.classList.toggle('on',arm===k);b.disabled=c>0||q<=0;b.querySelector('i').style.height=(q<=0?100:c/(SUP[k].cd/B.k.sup)*100)+'%';b.classList.toggle('dead',q<=0);}
 const a=$('#aim');a.hidden=!arm;if(arm)a.textContent=SUP[arm].name+': '+SUP[arm].sub+'. Tap the target.'+(/arty|gmlrs|mort/.test(arm)?' Keep clear of our own.':'');}
// ---------------------------------------------------------------- hands on the map
const ray=new THREE.Raycaster(),v2=new THREE.Vector2();
function pick(sx,sy){v2.set(sx/W*2-1,-(sy/H)*2+1);ray.setFromCamera(v2,cam);const o=ray.ray.origin,d=ray.ray.direction;let t=0,l=0;for(let i=0;i<260;i++){const y=o.y+d.y*t,g=G.ground(o.x+d.x*t,o.z+d.z*t);if(y<g){let a=l,b=t;for(let k=0;k<12;k++){const m=(a+b)/2;if(o.y+d.y*m<G.ground(o.x+d.x*m,o.z+d.z*m))b=m;else a=m;}return [o.x+d.x*b,o.z+d.z*b];}l=t;t+=Math.max(2.5,(y-g)*.55);if(t>8000)break;}return null;}
let marks=[];
function tap(x,y,dbl){if(mode!=='play')return;
 if(arm){const p=pick(x,y);if(p&&B.call(arm,p[0],p[1])){pings.push({x:p[0],z:p[1],r:SUP[arm].r,t:B.t+(arm==='heli'||arm==='recon'?40:arm==='arty'?12:8),c:'#ffd36b'});kg('glasgow_call',arm);}arm=null;supT();return;}
 let b=null,bd=26;for(const m of marks){const d=Math.hypot(m.x-x,m.y-y);if(d<bd){bd=d;b=m.u;}}
 if(b&&!b.side){if(dbl&&sel[0]===b)sel=B.units.filter(q=>!q.side&&q.n>0&&q.T.rear===b.T.rear&&Math.hypot(q.x-b.x,q.z-b.z)<480).sort((p,q)=>(p===b?-1:q===b?1:0));else sel=[b];asl=false;card();return;}
 if(!sel.length)return;const p=b?[b.x,b.z]:pick(x,y);if(!p)return;
 let [X,Z]=p;if(b&&sel.every(u=>u.T.rear))return;
 const us=sel.filter(u=>u.st!=='broken');if(!us.length){say({u:sel[0],txt:'is broken and not answering',lv:2});return;}
 B.order(us,X,Z,asl||b?'assault':'move');pings.push({x:X,z:Z,r:30,t:B.t+2.5,c:asl||b?'#ff8d6b':'#8fd0ff'});asl=false;card();}
function controls(){const el=$('#ov'),P=new Map();let mv=0,t0=0,lx=0,ly=0,ld=0,la=0,lastT=0,lastX=0,lastY=0,rb=false;
 addEventListener('pointerdown',e=>{if(mode==='play')hands();},true);el.addEventListener('pointermove',()=>{if(P.size)touch=clk;});
 el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);rb=e.button===2;if(P.size===1){mv=0;t0=performance.now();}if(P.size===2){const [a,b]=[...P.values()];ld=Math.hypot(a[0]-b[0],a[1]-b[1]);la=Math.atan2(b[1]-a[1],b[0]-a[0]);mv=99;}});
 el.addEventListener('pointermove',e=>{const p=P.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];p[0]=e.clientX;p[1]=e.clientY;if(mode!=='play')return;
  if(P.size===1){mv+=Math.abs(dx)+Math.abs(dy);if(mv<9)return;if(rb||e.shiftKey){C.ty-=dx*.006;return;}const k=C.d*1.12*Math.tan(Fb*Math.PI/360)*2/H,c=Math.cos(C.yaw),s=Math.sin(C.yaw),yy=dy*k*1.35,xx=dx*k;C.tx-=c*xx+s*yy*-1*-1;C.tz-=-s*xx+c*yy;C.x=C.tx;C.z=C.tz;lim();}
  else if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),q=Math.atan2(b[1]-a[1],b[0]-a[0]);C.td=clamp(C.td*ld/Math.max(20,d),70,3900);C.d=C.td;let w=q-la;w=Math.atan2(Math.sin(w),Math.cos(w));C.ty+=w;C.yaw=C.ty;ld=d;la=q;C.tx-=(Math.cos(C.yaw)*dx+Math.sin(C.yaw)*dy)*C.d*.0006;C.tz-=(-Math.sin(C.yaw)*dx+Math.cos(C.yaw)*dy)*C.d*.0006;lim();}});
 const up=e=>{if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(P.size===0&&mv<9&&performance.now()-t0<600&&e.type==='pointerup'&&!rb){const n=performance.now(),d=n-lastT<330&&Math.hypot(e.clientX-lastX,e.clientY-lastY)<26;lastT=n;lastX=e.clientX;lastY=e.clientY;tap(e.clientX,e.clientY,d);}};
 el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());
 el.addEventListener('wheel',e=>{e.preventDefault();if(mode==='play'){hands();C.td=clamp(C.td*Math.exp(e.deltaY*.0011),70,3900);}},{passive:false});
 addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(mode!=='play')return;hands();if(e.key==='c')$('#au').click();const n=+e.key;if(n>=1&&n<=6){const k=Object.keys(SUP)[n-1];if(B.cd[k]<=0&&B.batt(k)>0){arm=arm===k?null:k;supT();}}if(e.key===' '){e.preventDefault();setPause(!paused);}if(e.key==='Escape'){arm=null;sel=[];supT();card();}if(e.key==='g')$('#bb').click();});
 addEventListener('keyup',e=>keys[e.key.toLowerCase()]=0);addEventListener('blur',()=>{for(const k in keys)keys[k]=0;});
 $('#mini').addEventListener('pointerdown',e=>{const go=e=>{const r=mm.getBoundingClientRect();C.tx=G.X0+(e.clientX-r.left)/r.width*G.W;C.tz=G.Z0+(e.clientY-r.top)/r.height*G.H;lim();};go(e);const m=e=>go(e);mm.setPointerCapture(e.pointerId);mm.addEventListener('pointermove',m);mm.addEventListener('pointerup',()=>mm.removeEventListener('pointermove',m),{once:true});});
 document.querySelectorAll('#card [data-o]').forEach(b=>b.onclick=()=>{const o=b.dataset.o;if(o==='dig')B.dig(sel);if(o==='back')B.back(sel);if(o==='assault')asl=!asl;card();});
 $('#bb').onclick=()=>{if(!sel.length)return;const u=sel[0];sel=B.units.filter(q=>!q.side&&q.n>0&&q.b===u.b).sort((a,b)=>a===u?-1:b===u?1:0);card();};$('#cx').onclick=()=>{sel=[];asl=false;card();};$('#cg').onclick=()=>sel[0]&&fly(sel[0].x,sel[0].z,W<H?230:180);
 $('#spd').onclick=()=>{speed=speed===1?2:1;$('#spd').textContent=speed+'×';};$('#pz').onclick=()=>setPause(!paused);const au=()=>{$('#au').classList.toggle('on',AU.on);$('#au').setAttribute('aria-pressed',AU.on);};au();$('#au').onclick=()=>{AU.on=!AU.on;if(AU.on)touch=-99;try{localStorage.setItem('gl_auto',AU.on?'1':'0');}catch(e){}au();say({txt:AU.on?'Action camera on. It follows the fighting until you touch the map.':'Action camera off.',lv:1});};$('#mu').onclick=()=>{muted=!muted;S.mute(muted);$('#mu').classList.toggle('x',muted);};
 $('#resume').onclick=()=>setPause(false);$('#quit').onclick=()=>{setPause(false);toMenu();};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')setPause(true);});}
const keys={};
function setPause(v){paused=v;$('#pz').classList.toggle('on',v);$('#pause').hidden=!v;S.pause(v);}
function toMenu(){mode='menu';document.body.className='';$('#over').hidden=true;$('#menu').hidden=false;B=new Battle(5,'normal');tr.reset();clearCity();resetFx();clearDebris();C.td=1900;sel=[];card();$('#log').innerHTML='';}
function menu(){document.querySelectorAll('#menu [data-s]').forEach(b=>b.onclick=()=>{skill=b.dataset.s;document.querySelectorAll('#menu [data-s]').forEach(q=>q.setAttribute('aria-pressed',q===b));});$('#go').onclick=begin;$('#again').onclick=begin;$('#back').onclick=toMenu;}
function lim(){C.tx=clamp(C.tx,G.X0+60,-G.X0-60);C.tz=clamp(C.tz,G.Z0+60,-G.Z0-60);}
// ---------------------------------------------------------------- counters over the field
const P3=new THREE.Vector3();
function scr(x,y,z){P3.set(x,y,z).project(cam);return P3.z>1?null:[(P3.x*.5+.5)*W,(-P3.y*.5+.5)*H];}
function symbol(c,t,s){c.beginPath();if(t==='inf'||t==='mech'){c.moveTo(-s,-s*.66);c.lineTo(s,s*.66);c.moveTo(s,-s*.66);c.lineTo(-s,s*.66);}if(t==='tank'||t==='mech'){c.moveTo(s*.66,0);c.ellipse(0,0,s*.66,s*.36,0,0,7);}if(t==='recce'){c.moveTo(-s,s*.66);c.lineTo(s,-s*.66);c.moveTo(s*.66,0);c.ellipse(0,0,s*.66,s*.36,0,0,7);}if(t==='at'){c.moveTo(-s,s*.66);c.lineTo(0,-s*.66);c.lineTo(s,s*.66);}if(t==='mor'){c.moveTo(0,-s*.5);c.lineTo(0,s*.2);c.moveTo(-s*.25,-s*.22);c.lineTo(0,-s*.52);c.lineTo(s*.25,-s*.22);c.moveTo(s*.2,s*.38);c.arc(0,s*.38,s*.2,0,7);}if(t==='ad'){c.moveTo(-s,s*.66);c.quadraticCurveTo(0,-s*.6,s,s*.66);}if(t==='mlrs'){c.moveTo(-s*.35,-s*.1);c.lineTo(0,-s*.45);c.lineTo(s*.35,-s*.1);c.moveTo(-s*.35,-s*.34);c.lineTo(0,-s*.66);c.lineTo(s*.35,-s*.34);}c.stroke();if(t==='art'||t==='mlrs'){c.beginPath();c.arc(0,t==='art'?0:s*.3,s*.22,0,7);c.fill();}}
function overlay(now){const c=ox;c.clearRect(0,0,W,H);marks=[];if(mode!=='play')return;
 // aiming ring and pings
 const ring=(x,z,r,col,a,dash)=>{c.beginPath();let f=1;for(let i=0;i<=30;i++){const q=i/30*6.2832,X=x+Math.cos(q)*r,Z=z+Math.sin(q)*r,p=scr(X,G.ground(X,Z)+1,Z);if(!p){f=1;continue;}f?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1]);f=0;}c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=2;c.setLineDash(dash||[]);c.stroke();c.setLineDash([]);c.globalAlpha=1;};
 pings=pings.filter(p=>p.t>B.t);for(const p of pings)ring(p.x,p.z,p.r,p.c,Math.min(1,(p.t-B.t)/2)*.85,p.r>40?[7,6]:null);
 for(const o of B.obj){const y=G.ground(o.x,o.z),p=scr(o.x,y+70,o.z),q=scr(o.x,y,o.z);if(!p||p[0]<-60||p[0]>W+60||p[1]<-20||p[1]>H+20)continue;const col=o.own?'#ff6f5e':'#cfe6ff';c.globalAlpha=.9;c.strokeStyle=col;c.lineWidth=1.5;if(q){c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke();}c.font='600 12px Archivo,system-ui,sans-serif';c.textAlign='left';const w=c.measureText(o.n).width+14;c.fillStyle=o.own?'#a3281c':'#1c3a5c';c.fillRect(p[0],p[1]-10,w,19);if(o.cap>0){c.fillStyle=o.own?'#5aa6ea':'#ff6f5e';c.fillRect(p[0],p[1]+6,w*o.cap,3);}c.fillStyle='#fff';c.fillText(o.n,p[0]+7,p[1]+4);c.globalAlpha=1;}
 for(const u of sel){if(u.path.length){c.beginPath();let p=scr(u.x,G.ground(u.x,u.z)+2,u.z),on=!!p;if(p)c.moveTo(p[0],p[1]);const st=Math.max(1,u.path.length/24|0);for(let i=0;i<u.path.length;i+=st){const a=u.path[i],q=scr(a[0],G.ground(a[0],a[1])+2,a[1]);if(!q){on=false;continue;}on?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);on=true;}c.strokeStyle=u.ord==='assault'?'#ff9d7d':'#9fd6ff';c.lineWidth=2.5;c.setLineDash([8,7]);c.lineDashOffset=-now*18%15;c.stroke();c.setLineDash([]);}ring(u.x,u.z,u.T.ur*1.15,'#ffffff',.55);}
 const L=[];for(const u of B.units){if(u.n<=0||(u.side&&u.seen<B.t-6))continue;const p=scr(u.x,G.ground(u.x,u.z)+(C.d<400?16:26),u.z);if(!p||p[0]<-20||p[0]>W+20||p[1]<-20||p[1]>H+20)continue;L.push({x:p[0],y:p[1]-16,u});}
 // nudge counters apart so each can be tapped
 for(let k=0;k<4;k++)for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j],dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)<29&&Math.abs(dy)<24){const q=(29-Math.abs(dx))/2,r=(24-Math.abs(dy))/2;if(q<r){const s=dx<0?-1:1;a.x-=q*s;b.x+=q*s;}else{const s=dy<0?-1:1;a.y-=r*s;b.y+=r*s;}}}
 L.sort((a,b)=>a.y-b.y);for(const m of L){const u=m.u,on=sel.includes(u);c.save();c.translate(m.x,m.y);const s=on?13.5:11.5;if(u.st==='broken'&&(now*3|0)%2)c.globalAlpha=.4;c.shadowColor='rgba(8,14,24,.55)';c.shadowBlur=5;
  c.fillStyle=u.side?'#d9483a':'#3f8fd6';c.strokeStyle=on?'#fff':'#0b1522';c.lineWidth=on?2.6:1.5;c.beginPath();if(u.side){c.moveTo(0,-s*1.1);c.lineTo(s*1.25,0);c.lineTo(0,s*1.1);c.lineTo(-s*1.25,0);c.closePath();}else c.rect(-s*1.12,-s*.76,s*2.24,s*1.52);c.fill();c.shadowBlur=0;c.stroke();
  c.strokeStyle=c.fillStyle='#08111c';c.lineWidth=1.5;if(u.side){c.save();c.scale(.56,.66);c.lineWidth=2.2;symbol(c,u.T.sym,s*1.05);c.restore();}else{c.save();c.beginPath();c.rect(-s*1.12,-s*.76,s*2.24,s*1.52);c.clip();c.scale(1.12,1.15);symbol(c,u.T.sym,s);c.restore();}
  const y=s+3.5,w=s*1.9;c.fillStyle='rgba(8,14,24,.8)';c.fillRect(-w/2-1,y-1,w+2,5);const f=u.n/u.n0;c.fillStyle=f>.6?'#9be08a':f>.3?'#ffcf5c':'#ff6b57';c.fillRect(-w/2,y,w*f,3);
  if(u.fire){c.fillStyle='#ffdd88';c.beginPath();c.arc(s*1.12,-s*.8,2.6+Math.sin(now*14+u.id)*.9,0,7);c.fill();}
  if(!u.side&&u.dug>.75){c.strokeStyle='#fff';c.lineWidth=2;c.beginPath();c.moveTo(-s*.9,-s-3);c.lineTo(-s*.9,-s);c.lineTo(s*.9,-s);c.lineTo(s*.9,-s-3);c.stroke();}
  if(!u.side&&u.sup>.62){c.fillStyle='#ffcf5c';c.font='700 11px Archivo,sans-serif';c.textAlign='center';c.fillText('!',-s*1.45,4);}
  if(on&&sel.length===1||C.d<330){c.font='600 11px Archivo,system-ui,sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(8,14,24,.75)';const q=u.side?TN[u.type]:u.c;c.strokeText(q,0,-s-6);c.fillStyle='#fff';c.fillText(q,0,-s-6);}
  c.restore();marks.push(m);}
}
function mini(){const w=mm.width,h=mm.height,c=mx;c.drawImage(miniMap,0,0,w,h);const X=x=>(x-G.X0)/G.W*w,Z=z=>(z-G.Z0)/G.H*h,k=w/150;
 for(const o of B.obj){c.fillStyle=o.own?'#c8301f':'#1d5f9e';c.strokeStyle='#fff';c.lineWidth=k;c.beginPath();c.arc(X(o.x),Z(o.z),(o.id==='hq'?4.4:3.3)*k,0,7);c.fill();c.stroke();}
 for(const u of B.units){if(u.n<=0||(u.side&&u.seen<B.t-6))continue;c.fillStyle=u.side?'#e02a17':'#0a78dc';const s=(sel.includes(u)?4.6:3.2)*k;c.fillRect(X(u.x)-s/2,Z(u.z)-s/2,s,s);}
 for(const s of B.shots)if(s.p&&(s.kind==='isk'||s.kind==='kal'||s.kind==='ger')){c.fillStyle='#ff9a00';c.fillRect(X(s.p[0])-k,Z(s.p[2])-k,2*k,2*k);}
 c.strokeStyle='#fff';c.lineWidth=1.4*k;c.beginPath();[[0,0],[W,0],[W,H],[0,H]].forEach(([x,y],i)=>{const p=pick2(x,y);i?c.lineTo(X(p[0]),Z(p[1])):c.moveTo(X(p[0]),Z(p[1]));});c.closePath();c.stroke();}
function pick2(x,y){v2.set(x/W*2-1,-(y/H)*2+1);ray.setFromCamera(v2,cam);const o=ray.ray.origin,d=ray.ray.direction,t=d.y<-.02?Math.min(5200,(o.y-40)/-d.y):5200;return [o.x+d.x*t,o.z+d.z*t];}
// ---------------------------------------------------------------- the clock
function tickSim(dt){B.step(dt);for(const e of B.ev){if(e.k==='say')say(e);else if(e.k==='take'){say({txt:e.o.own?e.o.n+' has been lost':e.o.n+' is ours again',lv:e.o.own?2:1,x:e.o.x,z:e.o.z});}else if(e.k==='over'){}else{const q=tr.event(e,B,C.d);if(q)C.shake=Math.max(C.shake,q*clamp(300/(Math.hypot(e.x-C.x,e.z-C.z)+C.d*.5),0,1.2));}}B.ev.length=0;}
let sag=false,sT=0,last=0,acc=0,slow=0,fr=0,ht=0,sh=0,px=0,pz=0,pd=0,dT=0;
function loop(ms){requestAnimationFrame(loop);const now=ms/1000;let dt=Math.min(.08,now-last||.016);last=now;fr++;
 if(mode==='play'){slow=slow*.97+dt*.03;if(!low&&fr>240&&slow>.036){low=true;quality(.55);size();}}
 let g=mode==='play'&&!paused?dt*speed:mode==='over'?dt*.4:0;
 if(mode==='play'&&!paused){acc+=g;let n=0;while(acc>=.1&&n++<4){acc-=.1;tickSim(.1);if(B.over){end();break;}}if((B.dirty||sag)&&now>dT){const q=Math.min(.3,now-sT);sT=now;dT=now+.045;B.dirty=0;sag=setDamage(B.dmg,q*speed);}else if(!sag)sT=now;}
 if(mode==='play'){const s=C.d*dt*.9,c=Math.cos(C.yaw),n=Math.sin(C.yaw);const mvx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),mvz=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);C.tx+=(c*mvx+n*mvz)*s;C.tz+=(-n*mvx+c*mvz)*s;if(keys.q)C.ty-=dt*1.3;if(keys.e)C.ty+=dt*1.3;lim();}
 else if(mode==='menu'){C.ty+=dt*.035;}
 if(!paused)clk+=dt;direct(clk);if(Object.values(keys).some(v=>v))touch=clk;const k=1-Math.exp(-dt*(mode==='play'?(soft?1.5:6):1.5));C.x+=(C.tx-C.x)*k;C.z+=(C.tz-C.z)*k;C.d+=(C.td-C.d)*(1-Math.exp(-dt*(soft?1.25:C.d>C.td*1.6?1.6:7)));C.yaw+=(C.ty-C.yaw)*(1-Math.exp(-dt*(mode==='menu'?50:soft?1.1:5)));
 const f=clamp(Math.log(C.d/110)/Math.log(36),0,1),pit=(mode==='menu'?27:37+f*24)*Math.PI/180,tl=mode==='menu'?1:clamp((C.d-130)/1000,0,1),fv=19+(Fb-19)*Math.pow(tl,.75),D=C.d*Math.tan(Fb*Math.PI/360)/Math.tan(fv*Math.PI/360),gy=G.ground(C.x,C.z);C.shake*=Math.exp(-dt*5);const q=Math.min(3.5,C.shake)*C.d*.0042;
 const ex=C.x+Math.sin(C.yaw)*Math.cos(pit)*D+(Math.random()-.5)*q,ez=C.z+Math.cos(C.yaw)*Math.cos(pit)*D+(Math.random()-.5)*q;let top=G.ground(ex,ez)+22;if(D<620)G.near(ex,ez,16,b=>{if(B.dmg[b.id]<.45)top=Math.max(top,(b.y??0)+b.h+(b.rh||0)+14);});C.top=C.top===undefined?top:C.top+(top-C.top)*Math.min(1,dt*5);cam.position.set(ex,Math.max(gy+Math.sin(pit)*D,C.top),ez);cam.lookAt(C.x,gy+C.d*.03,C.z);if(C.fix){cam.position.set(...C.fix.p);cam.lookAt(...C.fix.l);}cam.fov=fv;cam.near=Math.max(3,D*.06);cam.far=D*3+6500;nearU.value=clamp((880-C.d)/480,0,1);if(fr%8===0)nearShow(C.x,C.z,C.d);cam.updateProjectionMatrix();cam.updateMatrixWorld();sky.position.copy(cam.position);
 scene.fog.near=D+C.d*.35+110;scene.fog.far=D+C.d*1.6+2000;fogU.near.value=scene.fog.near;fogU.far.value=scene.fog.far;
 if(fr%20===1)look(mode==='menu'?.16:clamp(B.t/LEN*.95+.05,0,1));
 const R2=clamp(C.d*.8,80,1150),tx=2*R2/sun.shadow.mapSize.x;if(R2!==sh||Math.hypot(C.x-px,C.z-pz)>R2*.06||fr%4===0){sh=R2;px=C.x;pz=C.z;const cx=Math.round((C.x-Math.sin(C.yaw)*C.d*.14)/tx)*tx,cz=Math.round((C.z-Math.cos(C.yaw)*C.d*.14)/tx)*tx;sun.target.position.set(cx,gy,cz);sun.position.copy(look.dir).multiplyScalar(1900).add(sun.target.position);const o=sun.shadow.camera;o.left=o.bottom=-R2;o.right=o.top=R2;o.near=300;o.far=3600;o.updateProjectionMatrix();R.shadowMap.needsUpdate=true;}
 U.time.value=(U.time.value+(mode==='play'?g:dt))%1000;const bt=mode==='play'||mode==='over'?(loop.ft=(loop.ft||0)+(mode==='over'?dt*.5:g)):(loop.ft=(loop.ft||0)+dt);
 tr.update(B,mode==='play'?g:0,C,C.d,dt);flushDebris();tickFx(bt);cityTick(now);const sn=clamp(C.d*.6,70,620);snowMat.uniforms.s.value=sn;snowMat.uniforms.c.value.set(C.x+(cam.position.x-C.x)*.3,gy+(cam.position.y-gy)*.3,C.z+(cam.position.z-C.z)*.3);
 R.render(scene,cam);overlay(now);S.listen(C.x,C.z,C.d);
 if(mode==='play'&&now>ht){ht=now+.2;mini();supT();card();const m=8*60+40+B.t/LEN*430,h=m/60|0;$('#ck').textContent=String(h).padStart(2,'0')+':'+String(m%60|0).padStart(2,'0');$('#hd').textContent=(B.held??9)+'/9 held';$('#sa').style.width=(B.sA??1)*100+'%';$('#sb').style.width=(B.sB??1)*100+'%';}
}
