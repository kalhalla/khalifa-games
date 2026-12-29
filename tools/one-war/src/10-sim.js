/* ---------- the battle, as pure rules ----------
   No screen, no network. The host's phone runs step(); the other phone holds a copy and draws it. Also runs in Node (qa/balance.js).
   Field: x -18.5..18.5, z -44 (enemy) to 22 (home). The wall stands at z=12, the yard is behind it. Two rocks stand between the roads. */
var OW=(function(){
  var ROAD={L:[[-11,-44],[-11,-33],[-6.8,-24],[-12.5,-13],[-7.8,-2],[-10.5,6],[-9.5,11]],R:[[11,-44],[11,-33],[6.8,-24],[12.5,-13],[7.8,-2],[10.5,6],[9.5,11]]};
  var PADS=[null,[-15,-27],[-3.4,-19.5],[-16.6,-8],[-3.6,-4.5],[-5.2,5],[15,-27],[3.4,-19.5],[16.6,-8],[3.6,-4.5],[5.2,5]];
  var ROCKS=[[0,-30,3.2],[.4,-11.8,2.1]];
  var K={W:18.5,TOP:-44,BOT:22,WALL:12,SX:0,SZ:17,EX:17.8,NTH:-40,STH:21,BGX:7.5,BGZ:19.5,COST:{g:60,m:90},SCRAP:17,HPW:155,HP1:83,LULL:5,HOLD:20,HPF:130,GUNR:14,MORR:19,GDMG:28,GCD:2.2,GSP:27,CD:3.6,SHELL:.9,STRIKE:38,BOMBS:10,WAVES:3,READY:12,BREAK:12};
/* [seconds, type, road]. w walker, f flyer */
function run(a,t,ty,rd,n,gap){for(var i=0;i<n;i++)a.push([t+i*gap,ty,rd]);return a;}
/* Bursts with a breather between them. A burst's 4th field is its number: the clock stops before a new one until the last is nearly beaten */
function waveList(n){var a=[],t=0,b=0,burst=function(L){var m=0;b++;L.forEach(function(g){run(a,t+(g[3]||0),g[0],g[1],g[2],1.6);m=Math.max(m,(g[3]||0)+(g[2]-1)*1.6);});a.forEach(function(e){if(!e[3])e[3]=b;});t+=m+K.LULL;};
  if(n===1){run(a,0,'w','L',7,3.4);}
  if(n===2){burst([['w','R',4]]);burst([['w','L',5]]);burst([['w','R',3],['w','L',3,.8]]);}
  if(n===3){burst([['f','L',2],['w','R',5,2]]);burst([['w','L',5],['f','R',3,4]]);burst([['w','R',4],['w','L',4,.8],['f','L',2,3],['f','R',1,7]]);}
  return a.sort(function(p,q){return p[0]-q[0];});}
  var OFFER={1:['cash','strike'],2:['repair','cash']};
function hyp(a,b){return Math.sqrt(a*a+b*b);}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function make(o){o=o||{};var s=(o.seed||1)>>>0;
  return {rnd:function(){s=(s+0x6D2B79F5)|0;var t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;},
    T:0,phase:'ready',pt:K.READY,wave:o.wave||1,wall:100,cash:60+(o.wave>1?(o.wave-1)*70:0),gcd:0,strikes:0,scd:14,run:null,picked:'',
    E:[],O:[],B:[],S:[],drv:{x:0,z:14.5,y:0,vx:0,vz:0,vy:0,h:Math.PI,hp:100,st:'ok',tm:0,rcd:0,ram:0,car:0,tow:[],hurt:9,ix:0,iz:0,hit:{}},
    q:null,qt:0,mark:null,pad:0,padT:0,nid:1,tut:o.tut?1:0,tt:0,fx:[],dE:{},dO:{},gone:[],
    st:{kills:0,scrap:0,blown:0,stolen:0,planted:0,shots:0,flung:0,got:0}};}
function byId(L,id){for(var i=0;i<L.length;i++)if(L[i].id===id)return L[i];return null;}
function fx(G){G.fx.push([].slice.call(arguments,1));}
/* fx codes: 1 gun shot, 2 blast, 3 enemy dies, 4 warning ring, 5 thud, 6 cash, 7 driver thrown, 8 stolen, 9 words, 10 planted, 11 ram, 12 wall hit, 13 driver down, 14 training over, 15 training step, 16 ram lands, 17 a gun shell bursts. 5 also says what: 1 a crate lands, 2 grab, 3 hook, 4 unbolt */
function say(G,who,text){fx(G,9,who,text);}
function setV(G,e,vx,vz){if(Math.abs(vx-e.vx)+Math.abs(vz-e.vz)>.02){e.vx=vx;e.vz=vz;G.dE[e.id]=1;}}
function spawn(G,ty,rd){var p=ROAD[rd][0],id=G.nid++,lane=(id%3)-1;
  var e={id:id,ty:ty,rd:rd,hp:ty==='f'?K.HPF:G.wave===1?K.HP1:K.HPW,x:p[0]+lane*1.15,z:p[1]-(ty==='f'?3:0),vx:0,vz:0,wp:1,lane:lane,m:'go',tm:0,tgt:0,at:0,stun:0};
  G.E.push(e);G.dE[id]=1;}
function kill(G,e){var i=G.E.indexOf(e);if(i<0)return;G.E.splice(i,1);G.gone.push(e.id);G.st.kills++;fx(G,3,e.x,e.z,e.ty==='f'?1:0);
  if(e.ty==='f'&&e.tgt)unlatch(G,e);
  if(e.ty==='w'||e.z>K.NTH){var w={id:G.nid++,k:'w',ty:'w',st:'ground',x:clamp(e.x,-K.EX,K.EX),z:clamp(e.z,K.NTH,K.STH),pad:e.ty==='f'?1:0,fx:0,fz:0,t0:0,tl:0,a:0};G.O.push(w);G.dO[w.id]=1;}}
function hurt(G,e,d){e.hp-=d;G.dE[e.id]=1;if(e.hp<=0)kill(G,e);}
function unlatch(G,e){var o=byId(G.O,e.tgt);e.tgt=0;if(!o)return;var d=G.drv;
  if(o.st==='fly'){if(d.st==='hang'){d.st='air';d.y=4;d.vy=0;d.vx=d.vz=0;d.tm=0;d.car=0;}toss(G,o,e.x,e.z,e.x,e.z,.6);}
  else if(o.st==='set')G.dO[o.id]=1;}
function toss(G,o,fx0,fz0,x,z,dur){o.st='air';o.pad=0;o.fx=fx0;o.fz=fz0;o.x=clamp(x,-K.EX,K.EX);o.z=clamp(z,K.NTH,K.STH);clear(o,1.3);o.t0=G.T;o.tl=G.T+dur;G.dO[o.id]=1;}
function letGo(G){var d=G.drv;
  if(d.car){var o=byId(G.O,d.car);if(o&&o.st==='drv'){o.st='ground';o.x=d.x;o.z=clamp(d.z,K.NTH,K.STH);G.dO[o.id]=1;}d.car=0;}
  for(var i=0;i<d.tow.length;i++){var w=byId(G.O,d.tow[i]);if(w){w.st='ground';w.x=clamp(d.x-Math.sin(d.h)*1.3*(i+1),-K.EX,K.EX);w.z=clamp(d.z-Math.cos(d.h)*1.3*(i+1),K.NTH,K.STH);clear(w,1.2);w.t0=G.T;G.dO[w.id]=1;}}
  d.tow=[];}
function throwDriver(G,x,z,pow){var d=G.drv;if(d.st==='air'||d.st==='down')return;
  if(d.st==='hang'){var e=null;G.E.forEach(function(q){if(q.tgt===d.car)e=q;});if(e){var o=byId(G.O,d.car);e.tgt=0;e.m='go';d.car=0;if(o)toss(G,o,e.x,e.z,e.x,e.z,.6);}}
  letGo(G);var dx=d.x-x,dz=d.z-z,l=hyp(dx,dz)||1;if(l<.3){dx=(G.rnd()-.5);dz=1;l=hyp(dx,dz);}
  d.st='air';d.vx=dx/l*pow;d.vz=dz/l*pow;d.vy=11;d.y=Math.max(d.y,.1);d.tm=0;G.st.blown++;fx(G,7,d.x,d.z);}
/* everything inside goes: enemies are hurt, the driver is thrown, loose crates jump, and heavy bombs knock planted guns off their pads */
function blast(G,x,z,r,dmg,heavy,safe){fx(G,2,x,z,r);var i,L=G.E.slice();
  for(i=0;i<L.length;i++)if(hyp(L[i].x-x,L[i].z-z)<r+.4){if(L[i].ty==='w')L[i].stun=.5;hurt(G,L[i],dmg);}
  if(safe)return;var d=G.drv;
  if((d.st==='ok'||d.st==='hang')&&hyp(d.x-x,d.z-z)<r+.5)throwDriver(G,x,z,heavy?15:11);
  for(i=0;i<G.O.length;i++){var o=G.O[i];if(o.k!=='c')continue;var q=hyp(o.x-x,o.z-z);
    if((o.st==='ground'&&q<r)||(o.st==='set'&&heavy&&q<r-.2)){if(o.st==='set')G.st.flung++;var a=G.rnd()*6.28;toss(G,o,o.x,o.z,o.x+Math.cos(a)*4,o.z+Math.abs(Math.sin(a))*3+1,.9);}}}
function bomb(G,x,z,dt,r,dmg,kind){G.B.push({x:x,z:z,t:G.T+dt,r:r,d:dmg,k:kind});fx(G,4,x,z,r,G.T+dt,kind);}
/* what the driver's one button does right now */
function ctx(G){var d=G.drv,i,o,b=null,bd=2.3,q;
  if(d.st==='hang')return {a:'LET GO'};
  if(d.st!=='ok')return {a:''};
  if(d.car){for(i=1;i<PADS.length;i++)if(hyp(PADS[i][0]-d.x,PADS[i][1]-d.z)<2.4&&!padUsed(G,i))return {a:'PLANT',pad:i};return {a:'DROP'};}
  var near=false;for(i=0;i<G.E.length;i++)if(hyp(G.E[i].x-d.x,G.E[i].z-d.z)<3)near=true;
  for(i=0;i<G.O.length;i++){o=G.O[i];if(o.k!=='c'||(o.st!=='ground'&&o.st!=='set'))continue;q=hyp(o.x-d.x,o.z-d.z)+(o.st==='set'?.4:0);if(q<bd){bd=q;b=o;}}
  if(b&&(!near||(d.rcd>0&&b.st==='ground')))return {a:b.st==='set'?'UNBOLT':'GRAB',o:b.id};
  return {a:'RAM'};}
function padUsed(G,i){for(var j=0;j<G.O.length;j++)if(G.O[j].st==='set'&&G.O[j].pad===i)return true;return false;}
function act(G){var c=ctx(G),d=G.drv,o,e;
  if(c.a==='LET GO'){e=null;G.E.forEach(function(q){if(q.tgt===d.car)e=q;});d.st='air';d.vx=e?e.vx:0;d.vz=e?e.vz:0;d.vy=0;d.tm=0;d.car=0;}
  else if(c.a==='PLANT'){o=byId(G.O,d.car);if(o){o.st='set';o.pad=c.pad;o.x=PADS[c.pad][0];o.z=PADS[c.pad][1];o.cd=.6;G.dO[o.id]=1;G.st.planted++;fx(G,10,o.x,o.z,c.pad);}d.car=0;if(G.pad===c.pad)G.pad=0;}
  else if(c.a==='DROP'){letGo(G);fx(G,5,d.x,d.z,2);}
  else if(c.a==='GRAB'||c.a==='UNBOLT'){letGo(G);o=byId(G.O,c.o);o.st='drv';o.pad=0;d.car=o.id;G.dO[o.id]=1;fx(G,5,d.x,d.z,c.a==='UNBOLT'?4:2);if(G.mark&&G.mark.id===o.id)G.mark=null;}
  else if(c.a==='RAM'&&d.rcd<=0){d.rcd=2.2;d.ram=.3;d.hit={};var b=null,bd=5;G.E.forEach(function(q){var l=hyp(q.x-d.x,q.z-d.z);if(l<bd){bd=l;b=q;}});
    if(b&&bd>.2)d.h=Math.atan2(b.x-d.x,b.z-d.z);fx(G,11,d.x,d.z,d.h);}}
/* the driver's legs: the other phone runs this too, so its own machine answers at once */
function drive(d,ix,iz,dt){var l=hyp(ix,iz);if(l>1){ix/=l;iz/=l;l=1;}
  var sp=d.car?7:[9.4,8.4,7.5,6.7][d.tow.length]||6.7,k=Math.min(1,(d.car||d.tow.length>1?6:8.5)*dt);
  if(d.ram>0){d.vx=Math.sin(d.h)*20;d.vz=Math.cos(d.h)*20;}
  else{d.vx+=(ix*sp-d.vx)*k;d.vz+=(iz*sp-d.vz)*k;if(l>.15)d.h=Math.atan2(ix,iz);}
  d.x=clamp(d.x+d.vx*dt,-K.W+.6,K.W-.6);d.z=clamp(d.z+d.vz*dt,K.NTH,K.BOT-.5);clear(d,.9);}
/* nothing on the ground stands inside a rock: slide it round the outside */
function clear(o,r){for(var i=0;i<ROCKS.length;i++){var k=ROCKS[i],x=o.x-k[0],z=o.z-k[1],l=hyp(x,z),m=k[2]+r;if(l<m){if(l<.05){x=1;l=1;}o.x=k[0]+x/l*m+(Math.abs(x)<.3?.12:0);o.z=k[1]+z/l*m;}}}
function cmd(G,role,c){if(G.phase==='won'||G.phase==='lost')return;var x=clamp(+c.x||0,-K.W,K.W),z=clamp(+c.z||0,K.TOP,K.BOT),d=G.drv;
  if(role==='D'){if(c.k==='in'){d.ix=clamp(+c.x||0,-1,1);d.iz=clamp(+c.z||0,-1,1);}else if(c.k==='act')act(G);else if(c.k==='skip')skip(G);return;}
  if(c.k==='skip'){skip(G);return;}
  if(c.k==='go'){if(!G.tut&&(G.phase==='pick'||G.phase==='ready'))G.pt=Math.min(G.pt,1);return;}
  if(c.k==='buy'){var ty=c.ty==='m'?'m':'g';if(G.cash<K.COST[ty]||(ty==='m'&&level(G)<3))return;G.cash-=K.COST[ty];
    var o={id:G.nid++,k:'c',ty:ty,st:'air',x:clamp(x,-15.5,15.5),z:clamp(z,13.8,20.4),pad:0,fx:0,fz:0,t0:G.T,tl:G.T+2.2,sky:1,cd:0,a:0};o.fx=o.x;o.fz=o.z;G.O.push(o);G.dO[o.id]=1;fx(G,4,o.x,o.z,1.3,o.tl,'c');}
  else if(c.k==='fire'){if(G.gcd>0)return;G.gcd=K.CD;G.st.shots++;bomb(G,x,z,K.SHELL,2.3,20,'s');fx(G,5,K.BGX,K.BGZ);}
  else if(c.k==='strike'){if(G.strikes<1||G.run||level(G)<2)return;G.strikes--;G.run={x:x,z:z,tx:x,tz:z,n:K.BOMBS,t:.35,vx:0,vz:0};fx(G,9,'C','AIRSTRIKE! MOVE!');}
  else if(c.k==='steer'){if(G.run){G.run.tx=x;G.run.tz=z;}}
  else if(c.k==='mark')mark(G,x,z,c.id|0,c.pad|0);
  else if(c.k==='pick'){var of=OFFER[G.wave];if(G.phase!=='pick'||G.picked||!of||of.indexOf(c.v)<0)return;G.picked=c.v;
    if(c.v==='cash'){G.cash+=50;}else if(c.v==='strike'){G.strikes++;}else G.wall=Math.min(100,G.wall+35);fx(G,6,0,13,0);}}
function mark(G,x,z,id,pad){
  if(pad>0&&pad<PADS.length){G.pad=pad;G.padT=G.T;say(G,'C','PAD '+pad+'!');return;}
  var o=byId(G.O,id);if(!o)return;G.mark={id:id,x:o.x,z:o.z,t:G.T};
  say(G,'C',o.k==='w'?'GRAB THAT SCRAP!':o.st==='set'?'MOVE GUN '+o.pad+'!':'GET THAT CRATE!');}
/* the newest thing each side has: airstrikes from wave 2, rockets and flyers from wave 3 */
function level(G){return G.phase==='pick'?G.wave+1:G.wave;}
/* training, before wave 1: 1 buy a gun, 2 choose its pad, 3 carry and plant it, 4 stop one raider, 5 bring its wreck home */
function train(G,dt){G.tt+=dt;var n=G.tut;
  if(n===1&&G.O.some(function(o){return o.k==='c';}))n=2;
  if(n===2&&G.pad)n=3;
  if((n===2||n===3)&&G.st.planted)n=4;
  if(n===4&&G.st.kills)n=5;
  if(n===5&&G.st.scrap)n=0;
  if(n!==G.tut){G.tut=n;G.tt=0;if(n===4){spawn(G,'w','L');var e=G.E[G.E.length-1];e.lane=0;e.x=-10.4;e.z=-17.5;e.wp=3;}if(n===0){G.pt=7;G.cash=Math.max(G.cash,40);fx(G,14);}else fx(G,15,n);}}
function skip(G){if(!G.tut)return;G.tut=0;G.pt=8;}
function stepE(G,e,dt){var d=G.drv,i,q,l;
  if(e.stun>0){e.stun-=dt;setV(G,e,0,0);return;}
  if(e.ty==='w'){
    var P=ROAD[e.rd],w=P[e.wp];
    if(e.m==='wall'){e.at-=dt;setV(G,e,0,0);if(e.at<=0){e.at=1;if(!G.tut)G.wall-=3.5;fx(G,12,e.x,K.WALL);}
      if(d.st==='ok'&&hyp(d.x-e.x,d.z-e.z)<1.7)hitDriver(G,5*dt);return;}
    var tx=w[0]+e.lane*1.15,tz=w[1],dx=tx-e.x,dz=tz-e.z;l=hyp(dx,dz);
    if(l<.15){if(e.wp<P.length-1){e.wp++;return;}e.m='wall';e.at=.6;G.dE[e.id]=1;return;}
    var ux=dx/l,uz=dz/l,stop=false;
    if(d.st==='ok'){var ax=d.x-e.x,az=d.z-e.z,al=hyp(ax,az);if(al<1.9&&(ax*ux+az*uz)>-.2){stop=true;hitDriver(G,7*dt);}}
    if(!stop)for(i=0;i<G.E.length;i++){q=G.E[i];if(q!==e&&q.ty==='w'&&q.rd===e.rd&&q.lane===e.lane&&q.z>e.z&&q.z-e.z<1.9&&Math.abs(q.x-e.x)<1.4){stop=true;break;}}
    if(stop)setV(G,e,0,0);else setV(G,e,ux*1.9,uz*1.9);
    e.x+=e.vx*dt;e.z+=e.vz*dt;return;}
  /* flyers: find something bolted, dropped or being carried, and take it home */
  var o=e.tgt?byId(G.O,e.tgt):null;
  if(e.m==='go'){
    e.tm-=dt;if(!o||e.tm<=0||o.k!=='c'||(o.st!=='ground'&&o.st!=='set'&&o.st!=='drv')){e.tm=.5;var b=null,bd=1e9;
      for(i=0;i<G.O.length;i++){q=G.O[i];if(q.k!=='c'||(q.st!=='ground'&&q.st!=='set'&&q.st!=='drv'))continue;var tk=false;for(var j=0;j<G.E.length;j++)if(G.E[j]!==e&&G.E[j].tgt===q.id)tk=true;if(tk)continue;
        var qx=q.st==='drv'?d.x:q.x,qz=q.st==='drv'?d.z:q.z;l=hyp(qx-e.x,qz-e.z)+(q.st==='set'?6:0);if(l<bd){bd=l;b=q;}}
      e.tgt=b?b.id:0;o=b;}
    var gx=o?(o.st==='drv'?d.x:o.x):e.lane*4,gz=o?(o.st==='drv'?d.z:o.z):-2;dx=gx-e.x;dz=gz-e.z;l=hyp(dx,dz);
    if(o&&l<.7){e.m='latch';e.tm=o.st==='set'?3.2:o.st==='drv'?.2:.9;setV(G,e,0,0);G.dE[e.id]=1;return;}
    if(l<.4)setV(G,e,0,0);else if(e.tm>.48||hyp(e.vx,e.vz)<.1||l<1)setV(G,e,dx/l*7.2,dz/l*7.2);
    e.x+=e.vx*dt;e.z+=e.vz*dt;}
  else if(e.m==='latch'){
    if(!o||(o.st!=='ground'&&o.st!=='set'&&o.st!=='drv')){e.m='go';e.tgt=0;G.dE[e.id]=1;return;}
    if(o.st==='drv'){if(hyp(d.x-e.x,d.z-e.z)>1.6){e.m='go';G.dE[e.id]=1;return;}}
    e.tm-=dt;if(e.tm<=0){if(o.st==='drv'){d.st='hang';say(G,'D','AAAH! PUT ME DOWN!');}o.st='fly';o.pad=0;G.dO[o.id]=1;e.m='carry';G.dE[e.id]=1;
      var side=e.x<0?-1:1;e.ex=side*23;e.ez=Math.max(-46,e.z-14);}}
  else{ /* carry */
    if(!o){e.m='go';e.tgt=0;return;}
    dx=e.ex-e.x;dz=e.ez-e.z;l=hyp(dx,dz)||1;var cs=d.st==='hang'&&d.car===o.id?2.7:3.9;setV(G,e,dx/l*cs,dz/l*cs);e.x+=e.vx*dt;e.z+=e.vz*dt;o.x=e.x;o.z=e.z;
    if(d.st==='hang'&&d.car===o.id){d.x=clamp(e.x,-K.EX,K.EX);d.z=e.z;d.y=2.6;}
    if(Math.abs(e.x)>20.5||e.z<-42.5){ if(d.st==='hang'&&d.car===o.id){d.st='air';d.car=0;d.vx=-Math.sign(e.x)*10;d.vz=10;d.vy=7;d.tm=0;}
      G.O.splice(G.O.indexOf(o),1);G.gone.push(o.id);G.E.splice(G.E.indexOf(e),1);G.gone.push(e.id);G.st.stolen++;fx(G,8,clamp(e.x,-17,17),e.z);}}}
function hitDriver(G,h){var d=G.drv;d.hp-=h;d.hurt=0;if(d.hp<=0&&d.st==='ok'){letGo(G);d.st='down';d.tm=4;d.hp=0;fx(G,13,d.x,d.z);}}
function stepD(G,dt){var d=G.drv,i,o;
  d.rcd=Math.max(0,d.rcd-dt);d.hurt+=dt;if(d.hurt>3&&d.st!=='down')d.hp=Math.min(100,d.hp+12*dt);
  if(d.st==='down'){d.tm-=dt;if(d.tm<=0){d.st='ok';d.hp=100;d.x=0;d.z=14.5;d.vx=d.vz=0;}return;}
  if(d.st==='hang')return;
  if(d.st==='air'){d.vy-=20*dt;d.y+=d.vy*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;if(Math.abs(d.x)>K.EX){d.x=clamp(d.x,-K.EX,K.EX);d.vx*=-.6;}if(d.z>K.STH||d.z<K.NTH){d.z=clamp(d.z,K.NTH,K.STH);d.vz*=-.6;}
    if(d.y<=0){d.y=0;if(d.vy<-7){d.vy*=-.35;d.vx*=.5;d.vz*=.5;fx(G,5,d.x,d.z);}else{d.st='ok';d.vx=d.vz=d.vy=0;d.rcd=Math.max(d.rcd,.4);}}return;}
  drive(d,d.ix,d.iz,dt);
  if(d.ram>0){d.ram-=dt;G.E.slice().forEach(function(e){if(!d.hit[e.id]&&hyp(e.x-d.x,e.z-d.z)<2){d.hit[e.id]=1;
      if(e.ty==='w'&&e.m!=='wall'){var l=hyp(e.vx,e.vz)||0,P=ROAD[e.rd],a=P[e.wp-1],b=P[e.wp],n=hyp(b[0]-a[0],b[1]-a[1]);e.x-=(b[0]-a[0])/n*3;e.z-=(b[1]-a[1])/n*3;}
      if(e.ty==='w')e.stun=.9;fx(G,16,e.x,e.z);hurt(G,e,e.ty==='f'?40:25);}});}
  if(!d.car){d.pt=(d.pt||0)-dt;if(d.pt<=0){var b=null,bd=2;G.E.forEach(function(e){var l=hyp(e.x-d.x,e.z-d.z);if(l<bd){bd=l;b=e;}});if(b){d.pt=.5;hurt(G,b,7);}}
    if(d.tow.length<3)for(i=0;i<G.O.length;i++){o=G.O[i];if(o.k==='w'&&o.st==='ground'&&G.T-o.t0>.8&&hyp(o.x-d.x,o.z-d.z)<1.9){o.st='tow';d.tow.push(o.id);G.dO[o.id]=1;fx(G,5,d.x,d.z,3);if(G.mark&&G.mark.id===o.id)G.mark=null;if(d.tow.length>=3)break;}}}
  if(d.tow.length&&hyp(d.x-K.SX,d.z-K.SZ)<3.1){var n=d.tow.length,c=n*K.SCRAP;d.tow.forEach(function(id){var w=byId(G.O,id);if(w){G.O.splice(G.O.indexOf(w),1);G.gone.push(id);}});d.tow=[];G.cash+=c;G.st.scrap+=n;G.st.got+=c;fx(G,6,K.SX,K.SZ,c);}}
function stepO(G,dt){for(var i=G.O.length-1;i>=0;i--){var o=G.O[i];if(o.k!=='c')continue;
  if(o.st==='air'&&G.T>=o.tl){o.st='ground';fx(G,5,o.x,o.z,1);G.dO[o.id]=1;if(o.sky){o.sky=0;blastCrate(G,o);}}
  if(o.st!=='set')continue;var held=false,b=null,bp=-1e9,j,e,l;for(j=0;j<G.E.length;j++)if(G.E[j].tgt===o.id&&G.E[j].m==='latch')held=true;
  o.cd-=dt;if(held||o.cd>0)continue;
  for(j=0;j<G.E.length;j++){e=G.E[j];l=hyp(e.x-o.x,e.z-o.z);if(o.ty==='g'?l>K.GUNR:(l>K.MORR||l<2.6||e.ty==='f'))continue;var p=e.z+(e.ty==='f'?40:0);if(p>bp){bp=p;b=e;}}
  if(!b){o.cd=.15;continue;}
  if(o.ty==='g'){var ft=Math.max(.16,hyp(b.x-o.x,b.z-o.z)/K.GSP);o.cd=K.GCD;fx(G,1,o.id,b.x,b.z,b.id,Math.round(ft*100)/100);G.S.push({id:b.id,x:b.x,z:b.z,t:G.T+ft,y:b.ty==='f'?1:0});}
  else{o.cd=3;bomb(G,b.x+b.vx*.9,b.z+b.vz*.9,.9,3,38,'m');fx(G,1,o.id,b.x,b.z);}}}
function blastCrate(G,o){var d=G.drv;if(d.st==='ok'&&hyp(d.x-o.x,d.z-o.z)<1.3)throwDriver(G,o.x,o.z,8);}
function step(G,dt){
  if(G.phase==='won'||G.phase==='lost')return;
  G.T+=dt;G.gcd=Math.max(0,G.gcd-dt);
  if(G.tut)train(G,dt);
  if(G.strikes<1&&!G.run&&level(G)>1){G.scd-=dt;if(G.scd<=0){G.scd=K.STRIKE;G.strikes=1;}}
  if(G.pad&&G.T-G.padT>30)G.pad=0;if(G.mark&&(G.T-G.mark.t>12||!byId(G.O,G.mark.id)))G.mark=null;
  if(!G.tut&&(G.phase==='ready'||G.phase==='pick')){G.pt-=dt;if(G.pt<=0){if(G.phase==='pick')G.wave++;G.phase='wave';G.q=waveList(G.wave);G.qt=0;G.bst=1;G.hold=0;G.picked='';}}
  if(G.phase==='wave'){var nx=G.q[0];
    if(G.wave>1&&nx&&nx[3]>1&&nx[3]!==G.bst&&nx[0]-G.qt<=K.LULL&&G.E.length>1&&(G.hold=(G.hold||0)+dt)<K.HOLD);else{if(nx&&nx[3]>1&&nx[3]!==G.bst&&nx[0]-G.qt<=K.LULL){G.bst=nx[3];if(G.E.length<2)say(G,'S','Quiet for a moment. Grab the scrap!');G.hold=0;}G.qt+=dt;}
    while(G.q.length&&G.q[0][0]<=G.qt){var s=G.q.shift();spawn(G,s[1],s[2]);}
    if(!G.q.length&&!G.E.length){if(G.wave>=K.WAVES)G.phase='won';else{G.phase='pick';G.pt=K.BREAK;if(G.wave===1)G.strikes=1;}}}
  if(G.run){var r=G.run,dx=r.tx-r.x,dz=r.tz-r.z,l=hyp(dx,dz),m=Math.min(l,17*dt);if(l>.01){r.x+=dx/l*m;r.z+=dz/l*m;}r.t-=dt;
    if(r.t<=0){r.t=.25;bomb(G,r.x,r.z,.9,3.4,34,'b');if(--r.n<=0)G.run=null;}}
  /* gun shells in the air. They follow their raider; if it is already gone they burst where it was */
  for(var si=G.S.length-1;si>=0;si--){var h=G.S[si],he=byId(G.E,h.id);if(he){h.x=he.x;h.z=he.z;}if(G.T<h.t)continue;G.S.splice(si,1);fx(G,17,h.x,h.z,h.y);
    G.E.slice().forEach(function(e){if(e!==he&&e.ty!=='f'&&!h.y&&hyp(e.x-h.x,e.z-h.z)<1.4)hurt(G,e,K.GDMG*.3);});if(he)hurt(G,he,K.GDMG);}
  for(var i=G.B.length-1;i>=0;i--){var b=G.B[i];if(G.T>=b.t){G.B.splice(i,1);blast(G,b.x,b.z,b.r,b.d,b.k==='b',b.k==='m');}}
  G.E.slice().forEach(function(e){if(G.E.indexOf(e)>=0)stepE(G,e,dt);});
  stepD(G,dt);stepO(G,dt);
  if(G.wall<=0){G.wall=0;G.phase='lost';}}
return {K:K,ROAD:ROAD,PADS:PADS,ROCKS:ROCKS,OFFER:OFFER,make:make,step:step,cmd:cmd,ctx:ctx,drive:drive,waveList:waveList,padUsed:padUsed,byId:byId,hyp:hyp,clamp:clamp,say:say,level:level};
})();
if(typeof module!=='undefined')module.exports=OW;
