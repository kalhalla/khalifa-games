/* ---------- two jobs ----------
   On a level with jobs:1 the crew share one drill, one tow rope and one gun. The Digger drills and tows. The Gunner shoots what is coming.
   The gun fills up while the Digger drills or tows, the drill overheats, and swapping kit fills the gun and cools the drill.
   All of it runs on the host. Friends receive it in one small message ten times a second ({t:'e'}), and send {t:'a'} for what they press. */
var JB={am:6,cd:0,ft:[],pv:V(0,0),pop:true,hurtT:-9,site:0,gold:0,ax:0,az:0,ar:0,am0:0,blew:[]},AMMAX=6,EN=[],altM=null,JOBTEST=/*JT*/0/*JT*/;
function isDig(p){return !LV.jobs||p.job==='d';}
function jobOff(p){return !!LV.jobs&&p===players[2]&&!p.remote;}
function crewMates(p){var o=[];for(var i=0;i<players.length;i++)if(players[i]!==p&&!jobOff(players[i]))o.push(players[i]);return o;}
function digger(){for(var i=0;i<players.length;i++)if(players[i].job==='d'&&!jobOff(players[i]))return players[i];return players[0];}
function gunner(){for(var i=0;i<players.length;i++)if(players[i].job==='g')return players[i];return players[1];}
function inTrouble(q){if(!LV.jobs||jobOff(q)||q.respawn>0)return false;if(q.tum>0||q.weak>0)return true;var r=Math.hypot(q.pos.x,q.pos.z);return r>25&&!q.rope&&(q.pos.x*q.vel.x+q.pos.z*q.vel.z)/r>2;}
function say(p,s,sh){if(p)tellP(p,s,sh||0,0);}
function sayAll(s,sh){for(var i=0;i<players.length;i++)if(players[i]===ME()||players[i].remote)tellP(players[i],s,sh||0,0);}

/* ---------- plain stand-in shapes, made from the kit the machines use. No art pass yet. ---------- */
(function(){
  function ball(r){return new THREE.SphereGeometry(r,12,9);}
  function leech(){var q=[[ball(0.62),0x7a2f9c,0,0.95,0],[ball(0.4),0x9c49c4,0,1.35,0.18],[ball(0.13),0xc8ff3a,0.2,1.42,0.5,0,0,0,KM.lamp],[ball(0.13),0xc8ff3a,-0.2,1.42,0.5,0,0,0,KM.lamp]],i;
    for(i=0;i<6;i++){var a=i/6*6.283;q.push([new THREE.ConeGeometry(0.13,1.0,6),0x5b2178,Math.cos(a)*0.6,0.5,Math.sin(a)*0.6,Math.sin(a)*0.8+Math.PI,0,Math.cos(a)*0.8]);}return hzMerge(q);}
  function rival(){return hzMerge([[ball(0.42),0x1b1b22,0,1.75,0],[ball(0.24),0xff3a2a,0,1.76,0.26,0,0,0,KM.lamp],[hzBox(0.72,0.85,0.5),0xb01818,0,1.05,0],[hzBox(0.6,0.75,0.4),0x2a2a33,0,1.15,-0.45],
    [hzBox(0.2,0.75,0.22),0xb01818,0.5,1.0,0.1,0.5,0,0.3],[hzBox(0.2,0.75,0.22),0xb01818,-0.5,1.0,0.1,0.5,0,-0.3],[hzBox(0.24,0.75,0.26),0x7d1010,0.2,0.35,-0.1,-0.4],[hzBox(0.24,0.75,0.26),0x7d1010,-0.2,0.35,-0.2,-0.6]]);}
  function mine(){var q=[[ball(0.7),0x33363f,0,1,0],[ball(0.24),0xff2a1a,0,1.68,0,0,0,0,KM.lamp]],d=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,-1,0]];
    d.forEach(function(v){q.push([new THREE.CylinderGeometry(0.09,0.14,0.5,7),0xe0a020,v[0]*0.8,1+v[1]*0.8,v[2]*0.8,v[2]*Math.PI/2,0,v[0]*Math.PI/2]);});return hzMerge(q);}
  for(var i=0;i<8;i++){
    var g=new THREE.Group();g.visible=false;W.add(g);
    var l=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3)),new THREE.LineBasicMaterial({color:0xff5040,toneMapped:false,fog:false}));l.frustumCulled=false;l.visible=false;W.add(l);
    var r=new THREE.Mesh(new THREE.RingGeometry(1.35,1.5,32).rotateX(-Math.PI/2),hzFlat(0xff3020,0.6));r.position.y=0.06;g.add(r);
    var ms=[leech(),rival(),mine()];ms.forEach(function(m){m.visible=false;g.add(m);});
    EN.push({on:false,k:0,x:0,z:0,vx:0,vz:0,hp:1,st:0,ti:-1,age:0,g:g,ms:ms,ln:l,ring:r,nx:0,nz:0,seen:0,hit:0});
  }
  altM=new THREE.Mesh(D.mesh.geometry,D.mesh.material);altM.visible=false;altM.rotation.set(0.2,0.7,0.15);W.add(altM);
})();
/* a bolt is a bright line that fades: the hit itself is instant, so a slow connection never makes a good shot miss */
var BOLT=[];(function(){for(var i=0;i<8;i++){var m=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,1,6).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xfff2a0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));m.visible=false;m.frustumCulled=false;W.add(m);BOLT.push({m:m,u:0});}})();
function boltFx(x,y,z,a,b,c){
  var o=BOLT[0],i;for(i=0;i<BOLT.length;i++)if(BOLT[i].u<o.u)o=BOLT[i];
  o.u=1;o.m.position.set((x+a)/2,(y+b)/2,(z+c)/2);o.m.scale.set(1,1,Math.hypot(a-x,b-y,c-z)||0.1);o.m.updateMatrixWorld(true);o.m.lookAt(W.localToWorld(new THREE.Vector3(a,b,c)));
  sfx('zap',x,z);burst(a,b,c,10,5,0.35,1,0.9,0.4);
}
function boomFx(x,y,z){sfx('crunch',x,z);sfx('thump',x,z);sfx('clang',x,z);burst(x,y,z,60,13,0.8,1,0.7,0.25);burst(x,y,z,26,7,1.1,1,0.35,0.12);puffs(x,y,z,14,6,1.6,0.35,0.3,0.28,1.8);var m=ME();shake=Math.max(shake,1.3*Math.max(0.2,1-Math.hypot(x-m.pos.x,z-m.pos.z)/26));}

/* ---------- start of a level ---------- */
function jobReset(){
  var i,p,a;JB.am=AMMAX;JB.cd=0;JB.pop=true;JB.shT=LV.shower?LV.shower[0]:0;JB.shN=0;JB.shG=0;JB.hurtT=-9;JB.site=0;JB.gold=0;JB.pv=V(0,0);JB.blew=[];JB.ft=(LV.foes||[]).map(function(c){return c.t;});JB.told={};
  D.hp=LV.hp||0;
  for(i=0;i<EN.length;i++)killFoe(EN[i]);
  for(i=0;i<players.length;i++){p=players[i];p.heat=p.jam=p.tum=p.weak=p.sw=0;p.ghost=p.off=0;p.spot=false;p.bc=1.5;p.bt=0;p.nx0=0;
    /* the first job alternates from level to level, so nobody is always the Gunner */
    p.job=!LV.jobs?'':(i===2?'d':((i+(NET.role==='solo'?0:(RUN.on?RUN.n:playLv)))%2?'g':'d'));}
  a=LV.alt;altM.visible=!!a;
  if(a){JB.ax=(RR+a.r*0.3)*Math.sin(a.a);JB.az=-(RR+a.r*0.3)*Math.cos(a.a);JB.ar=a.r;altSync();}
  (LV.mines||[]).forEach(function(m){var e=spawnFoe(2);if(e){e.x=m[0];e.z=m[1];}});
  if(LV.jobs)jobTell(ME(),true);
}
function jobTell(p,first){say(p,p.job==='d'?(first?'You are the DIGGER: you drill and you tow':'You have the DRILL and the rope'):(first?'You are the GUNNER: keep them alive':'You have the GUN'),0.1);}
function altSync(){var s=JB.ar/1.7;altM.scale.set(s,s*1.25,s);altM.position.set(JB.ax,0.95,JB.az);}
/* the crew freed the other stone: from here on that one is "the diamond" */
function takeSite(s){
  if(s!==1||JB.site===1||!LV.alt)return;JB.site=1;
  var x=D.pos.x,z=D.pos.z,r=D.r;D.pos=V(JB.ax,JB.az);D.r=JB.ar;D.nat=0;LV.m=LV.alt.m;if(RUN.on)RUN.val=RUN.val0=LV.alt.val;weigh();JB.ax=x;JB.az=z;JB.ar=r;altSync();
  var q=D.r/1.7;D.mesh.scale.set(q,q*1.25,q);
}
function jobBonus(){return (JB.gold?60:0)+(JB.site&&LV.alt?LV.alt.pay:0);}

/* ---------- being knocked into space ---------- */
function knock(p,nx,nz,sp,txt){
  if(!LV.jobs||p.respawn>0||p.tum>0)return;
  sp*=0.6+0.4*hzSuit(p);p.vel.x=nx*sp;p.vel.z=nz*sp;p.tum=1.3;p.weak=0;release(p);p.drill=-1;tellP(p,txt||'Knocked into space!',1.4,0.18);
  crewMates(p).forEach(function(q){if(q===ME()||q.remote)tellP(q,'They\'re flying off! CATCH them',0.3,0);});
}
function rescue(p,q){
  if(!q||p===q||p.respawn>0||p.tum>0||q.respawn>0||p.fireCd>0)return;
  if(Math.hypot(q.pos.x-p.pos.x,q.pos.z-p.pos.z)>36){say(p,'Too far away to catch');p.fireCd=0.4;return;}
  p.fireCd=0.4;p.rid=(p.rid||0)+1;p.rope={type:'p',pi:players.indexOf(q),rest:1,t0:t,dur:0.18,puffed:false,rid:p.rid};sfx('fire',p.pos.x,p.pos.z);say(q,'Caught! Hold on',0.2);
}
/* the line pulls the one who is drifting, and tugs a little on the one who threw it */
function rescuePull(p,o,dt){
  var q=players[o.pi];if(!q||q.respawn>0){release(p);return;}
  var dx=p.pos.x-q.pos.x,dz=p.pos.z-q.pos.z,d=Math.hypot(dx,dz)||1e-3;dx/=d;dz/=d;
  if(d<2.4||t-o.t0>6){release(p);if(d<3.5){q.vel.x=p.vel.x;q.vel.z=p.vel.z;q.tum=q.weak=0;say(p,'Got them!');say(q,'Back on the job');}return;}
  /* the rock is in the way: swing them round it, not into it */
  var u=-(q.pos.x*dx+q.pos.z*dz);if(u>0&&u<d){var cx=q.pos.x+dx*u,cz=q.pos.z+dz*u,cd=Math.hypot(cx,cz),qr=Math.hypot(q.pos.x,q.pos.z)||1;if(cd<RR+1.6){var tx=-q.pos.z/qr,tz=q.pos.x/qr;if(tx*dx+tz*dz<0){tx=-tx;tz=-tz;}var w9=qr<RR+3?0.25:-0.5;dx=tx+q.pos.x/qr*w9;dz=tz+q.pos.z/qr*w9;}}
  var k=Math.min(1,4*dt);q.vel.x+=(dx*15-q.vel.x)*k;q.vel.z+=(dz*15-q.vel.z)*k;p.vel.x-=dx*2.5*dt;p.vel.z-=dz*2.5*dt;if(q.tum>0.1)q.tum=0.1;
}

/* ---------- swapping kit ---------- */
function swapAsk(p){
  if(!LV.jobs||p.respawn>0)return;
  var m=null,bd=1e9;crewMates(p).forEach(function(q){if(q.job!==p.job&&q.respawn<=0){var d=Math.hypot(q.pos.x-p.pos.x,q.pos.z-p.pos.z);if(d<bd){bd=d;m=q;}}});
  if(!m){say(p,'Nobody to swap with');return;}
  if(JB.cd>0){say(p,'Kit swapped a moment ago');return;}
  if(bd>8){say(p,'Get closer to swap');return;}
  var person=m===ME()||m.remote;
  if(person&&!(m.sw>0)){p.sw=5;say(p,'Asked to swap');say(m,'Swap kit? Press SWAP',0.2);return;}
  var j=p.job;p.job=m.job;m.job=j;p.sw=m.sw=0;p.heat=m.heat=p.jam=m.jam=0;release(p);release(m);p.drill=m.drill=-1;p.sk=m.sk=-1;JB.am=AMMAX;JB.cd=5;
  doFx(3,p.pos.x,1.2,p.pos.z);doFx(3,m.pos.x,1.2,m.pos.z);jobTell(p);if(person)jobTell(m);
}

/* ---------- the gun ---------- */
/* k: r a rock, e a foe, m your mate, s a seam, d the diamond, n nothing in particular */
function shoot(p,k,i,x,z){
  if(p.respawn>0||p.tum>0||p.fireCd>0)return;
  if(p.job!=='g'){say(p,'The Gunner has the gun. SWAP to use it');p.fireCd=0.4;return;}
  if(JB.am<1){p.fireCd=0.5;say(p,'Gun empty! It fills while they drill or tow');return;}
  var o,y=1,l,dx,dz,q;
  if(k==='r'){o=inc[i|0];if(!o||!o.on)return;x=o.x;y=o.y;z=o.z;}
  else if(k==='e'){o=EN[i|0];if(!o||!o.on)return;x=o.x;z=o.z;}
  else if(k==='m'){o=players[i|0];if(!o||o===p||o.respawn>0)return;x=o.pos.x;z=o.pos.z;}
  else if(k==='s'){o=SEAM[i|0];if(!o||o.pr>=1)return;x=o.x;z=o.z;}
  else if(k==='d'){x=D.pos.x;z=D.pos.z;}
  dx=x-p.pos.x;dz=z-p.pos.z;l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;
  if(l>34){if(k!=='n'){say(p,'Out of range');p.fireCd=0.3;return;}x=p.pos.x+dx*30;z=p.pos.z+dz*30;}
  p.fireCd=0.2;JB.am-=1;p.aim=Math.atan2(dx,dz);p.aimT=0.6;p.vel.x-=dx*0.9;p.vel.z-=dz*0.9;
  doFx(7,p.pos.x+dx*0.8,1.1,p.pos.z+dz*0.8,x,y,z);
  if(k==='r'){
    /* a big rock is knocked down to a smaller one and pushed aside; the second shot finishes it */
    if(o.r>1.75){doFx(1,o.x,o.y,o.z);o.r*=0.6;o.mass=o.r*o.r*o.r*4;o.m.scale.set(o.r,o.r*o.yf,o.r);o.vx+=dx*7;o.vz+=dz*7;}
    else{doFx(1,o.x,o.y,o.z);killInc(o);}
    JB.told.kill=1;
  }else if(k==='e')foeHit(o,1,dx,dz);
  else if(k==='m'){o.vel.x+=dx*6;o.vel.z+=dz*6;doFx(2,x,1,z);tellP(o,'Oi! They shot you',0.5,0);}
  else if(k==='s'){
    if(LV.blast){if(LV.seq&&i!==seqNext()){say(p,'Not that one yet. Shoot the bright seam');return;}
      SEAM[i].pr=1;blast(o.x*1.05,o.z*1.05,7.5,12);seamDone(i,p);}
    else say(p,'Too tough to shoot. It needs the drill');
  }else if(k==='d'){if(D.lock){say(p,'It\'s stuck fast. The seams need drilling');}else if(!D.falling&&!D.cap){var f=9/D.m;D.vel.x+=dx*f;D.vel.z+=dz*f;if(LV.hp&&LV.glass)gemHurt('That was the diamond!');}}
}
/* everything near is thrown clear. Mines set each other off. */
function blast(x,z,R,sp){
  var i,p,dx,dz,d,e;doFx(8,x,1,z);
  for(i=0;i<players.length;i++){p=players[i];if(p.respawn>0)continue;dx=p.pos.x-x;dz=p.pos.z-z;d=Math.hypot(dx,dz)||1e-3;if(d>R)continue;
    /* never into the rock: bend the throw so that it goes up and away */
    dx/=d;dz/=d;var r=Math.hypot(p.pos.x,p.pos.z)||1,nx=p.pos.x/r,nz=p.pos.z/r,k=dx*nx+dz*nz;if(r<RR+3&&k<0.5){dx+=nx*(0.8-k);dz+=nz*(0.8-k);d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;}
    p.tum=0;knock(p,dx,dz,sp,'BOOM! Hold on');}
  if(!D.lock&&!D.falling&&!D.cap){dx=D.pos.x-x;dz=D.pos.z-z;d=Math.hypot(dx,dz)||1;if(d<R+D.r){D.vel.x+=dx/d*2.6;D.vel.z+=dz/d*2.6;if(LV.hp)gemHurt('The blast cracked it!');}}
  for(i=0;i<EN.length;i++){e=EN[i];if(!e.on)continue;d=Math.hypot(e.x-x,e.z-z);if(d>R)continue;if(e.k===2)e.fuse=e.fuse>0?e.fuse:0.15+0.1*(i%3);else foeHit(e,3,(e.x-x)/(d||1),(e.z-z)/(d||1));}
}

/* ---------- the diamond can crack ---------- */
function gemHurt(txt,dv){
  if(RUN.on){runHurt(txt,dv||3);return;}
  if(!LV.hp||D.lock||D.cap||D.falling||t-JB.hurtT<1.1||state!=='play')return;
  JB.hurtT=t;D.hp--;doFx(9,D.pos.x,1.2,D.pos.z);
  if(D.hp<=0){finish(false,'The diamond smashed to pieces. '+(LV.glass?'It cannot take hard knocks: brake before you reach the hull.':'The short cut is quick, but one bad swing is all it takes.'));return;}
  sayAll((txt||'Too hard! It cracked')+(D.hp===1?' One more and it\'s gone':''),0.6);
}

/* ---------- foes: 0 leech, 1 rival miner, 2 mine ---------- */
function killFoe(e){e.on=false;e.g.visible=false;e.ln.visible=false;e.fuse=0;}
function spawnFoe(k){
  var e=null,i;for(i=0;i<EN.length;i++)if(!EN[i].on){e=EN[i];break;}if(!e)return null;
  var a=rnd()*6.283,R=33;if(k===1){a=Math.atan2(D.pos.x,-D.pos.z)+(rnd()<0.5?-1:1)*(0.9+rnd()*0.7);}
  e.on=true;e.k=k;e.x=R*Math.sin(a);e.z=-R*Math.cos(a);e.vx=e.vz=0;e.st=0;e.ti=-1;e.age=0;e.hp=k===1?3:1;e.fuse=0;e.hit=0;e.wait=0;showFoe(e);
  if(k<2)sfx('warn',e.x,e.z);
  var key='f'+k;if(k<2&&!JB.told[key]&&state==='play'){JB.told[key]=1;var g=gunner(),d=digger();
    say(g,k?'Claim jumpers! Shoot them off the diamond':'Space leech! Shoot it before it grabs someone',0.2);say(d,k?'Claim jumpers! They want your diamond':'Space leech coming. Stay near your Gunner',0.2);}
  return e;
}
function showFoe(e){e.g.visible=true;for(var i=0;i<3;i++)e.ms[i].visible=i===e.k;e.ring.visible=e.k===2;}
function foeHit(e,n,dx,dz){
  if(e.k===2){e.fuse=0.001;return;}
  e.hp-=n;e.hit=1;e.vx+=dx*7;e.vz+=dz*7;
  if(e.k===1&&e.hp>0){doFx(2,e.x,1,e.z);if(e.st===1&&e.hp===1){e.st=0;e.wait=1.2;}return;}
  doFx(2,e.x,1,e.z);doFx(1,e.x,1,e.z);JB.told.kill=1;
  if(e.st===1&&e.k===0&&players[e.ti])say(players[e.ti],'It\'s off you!');
  killFoe(e);
}
function foeCount(k){var n=0;for(var i=0;i<EN.length;i++)if(EN[i].on&&EN[i].k===k)n++;return n;}
function foeStep(dt){
  var i,j,e,p,dx,dz,d,r;
  (LV.foes||[]).forEach(function(c,n){if(c.free&&(D.lock||D.pop))return;if((JB.ft[n]-=dt)>0)return;JB.ft[n]=c.every*(0.8+rnd()*0.4);if(foeCount(c.k)<(c.max||1)&&hzIdle<8)spawnFoe(c.k);});
  for(i=0;i<EN.length;i++){
    e=EN[i];if(!e.on)continue;e.age+=dt;
    if(e.k===0){
      if(e.st===1){
        p=players[e.ti];if(!p||p.respawn>0||jobOff(p)){e.st=0;e.ti=-1;continue;}
        r=Math.hypot(p.pos.x,p.pos.z)||1;e.x=p.pos.x+p.pos.x/r*0.9;e.z=p.pos.z+p.pos.z/r*0.9;e.vx=p.vel.x;e.vz=p.vel.z;
        hzPush(p,p.pos.x/r,p.pos.z/r,9.5,6,dt);continue;
      }
      if(e.wait>0){e.wait-=dt;e.vx*=Math.exp(-0.8*dt);e.vz*=Math.exp(-0.8*dt);e.x+=e.vx*dt;e.z+=e.vz*dt;continue;}
      p=players[e.ti];if(!p||p.respawn>0||jobOff(p)){e.ti=rnd()<0.6?players.indexOf(digger()):players.indexOf(gunner());continue;}
      dx=p.pos.x-e.x;dz=p.pos.z-e.z;d=Math.hypot(dx,dz)||1;
      e.vx+=(dx/d*6.2-e.vx)*Math.min(1,1.6*dt);e.vz+=(dz/d*6.2-e.vz)*Math.min(1,1.6*dt);
      if(d<1.5){e.st=1;doFx(2,e.x,1,e.z);tellP(p,p.job==='g'?'It\'s got you! Shoot it':'It\'s got you! Your Gunner must shoot it',0.7,0.1);if(p.job!=='g')say(gunner(),'Shoot the leech off them!',0.2);}
    }else if(e.k===1){
      if(D.falling||D.cap){e.st=2;}
      if(e.wait>0)e.wait-=dt;
      var ux=D.pos.x-SH.x,uz=D.pos.z-SH.z,ul=Math.hypot(ux,uz)||1,sd=(i%2?1:-1)*0.5;ux/=ul;uz/=ul;var wx=ux-uz*sd,wz=uz+ux*sd,wl=Math.hypot(wx,wz);wx/=wl;wz/=wl;
      var rk=Math.hypot(D.pos.x+wx*(D.r+4.5),D.pos.z+wz*(D.r+4.5));if(rk<RR+1.5){var tw=wx;wx=-wz*(i%2?1:-1);wz=tw*(i%2?1:-1);}
      dx=D.pos.x+wx*(D.r+4.5)-e.x;dz=D.pos.z+wz*(D.r+4.5)-e.z;d=Math.hypot(dx,dz)||1;
      if(e.st===2){r=Math.hypot(e.x,e.z)||1;e.vx+=e.x/r*9*dt;e.vz+=e.z/r*9*dt;if(r>44){killFoe(e);continue;}}
      else{var sp=Math.min(6.5,d*1.6);e.vx+=(dx/d*sp-e.vx)*Math.min(1,2*dt);e.vz+=(dz/d*sp-e.vz)*Math.min(1,2*dt);
        if(e.st===0&&!(e.wait>0)&&!D.lock&&Math.hypot(D.pos.x-e.x,D.pos.z-e.z)<D.r+7){e.st=1;doFx(3,D.pos.x,1,D.pos.z);sayAll('They\'ve hooked your diamond!',0.4);}
        if(e.st===1&&hzLive()){dx=e.x-D.pos.x;dz=e.z-D.pos.z;d=Math.hypot(dx,dz)||1;if(d>D.r+12)e.st=0;else hzPush(D,dx/d,dz/d,6/D.m,1.8,dt);}}
      /* ram them: it works, and it hurts */
      for(j=0;j<players.length;j++){p=players[j];if(p.respawn>0)continue;dx=e.x-p.pos.x;dz=e.z-p.pos.z;d=Math.hypot(dx,dz)||1;if(d<1.3){var rv=((p.vel.x-e.vx)*dx+(p.vel.z-e.vz)*dz)/d;p.vel.x-=dx/d*Math.max(2,rv);p.vel.z-=dz/d*Math.max(2,rv);foeHit(e,rv>4?2:0,dx/d,dz/d);if(!e.on)break;}}
      if(!e.on)continue;
    }else{
      if(e.fuse>0){e.fuse-=dt;if(e.fuse<=0){var bx=e.x,bz=e.z;killFoe(e);blast(bx,bz,5.5,11.5);if(state!=='play')return;}continue;}
      for(j=0;j<=players.length;j++){p=j<players.length?players[j]:D;if(j<players.length?p.respawn>0:!hzLive())continue;if(Math.hypot(p.pos.x-e.x,p.pos.z-e.z)<p.r+1.25)e.fuse=0.001;}
      continue;
    }
    e.x+=e.vx*dt;e.z+=e.vz*dt;r=Math.hypot(e.x,e.z)||1;if(r<RR+0.9){e.x*=(RR+0.9)/r;e.z*=(RR+0.9)/r;}
    if(e.age>60&&e.k===0)killFoe(e);
  }
}
/* what the FIRE button should aim at: whatever is about to hurt someone first */
function bestThreat(p){
  var b=null,bs=1e9,i,j,e,q,s,d;
  for(i=0;i<EN.length;i++){e=EN[i];if(!e.on||e.fuse>0)continue;d=Math.hypot(e.x-p.pos.x,e.z-p.pos.z);if(d>32)continue;
    if(e.k===0)s=e.st===1?-5:d*0.12;else if(e.k===1)s=e.st===1?-1:1+d*0.08;
    else{if(d<6.5)continue;s=9;for(j=0;j<players.length;j++){q=players[j];if(q.respawn<=0&&Math.hypot(e.x-q.pos.x,e.z-q.pos.z)<6.2)s=99;}if(s<99&&!D.lock)s=Math.hypot(e.x-D.pos.x,e.z-D.pos.z)<6.5+D.r?99:Math.min(9,Math.hypot(e.x-D.pos.x,e.z-D.pos.z)*0.3);if(s>4)continue;}
    if(s<bs){bs=s;b={k:'e',i:i};}}
  for(i=0;i<inc.length;i++){e=inc[i];if(!e.on)continue;var tc=e.inPlane?0:(e.vy?-e.y/e.vy:-1);if(tc<0||tc>3.4)continue;
    var x=e.x+e.vx*tc,z=e.z+e.vz*tc,near=1e9;for(j=0;j<players.length;j++){q=players[j];if(q.respawn<=0)near=Math.min(near,Math.hypot(x-q.pos.x,z-q.pos.z));}near=Math.min(near,Math.hypot(x-D.pos.x,z-D.pos.z)-D.r);
    if(near>e.r+4.5||Math.hypot(e.x-p.pos.x,e.z-p.pos.z)>34)continue;s=tc+near*0.15;if(s<bs){bs=s;b={k:'r',i:i};}}
  return b;
}
/* the one big button does the sensible thing */
function autoAct(p){
  if(p.ghost&&p.respawn>0){boo(p);return;}
  if(p.respawn>0||p.tum>0)return;
  var m=crewMates(p),i,b;for(i=0;i<m.length;i++)if(inTrouble(m[i])&&!(p.rope&&p.rope.type==='p')&&Math.hypot(m[i].pos.x-p.pos.x,m[i].pos.z-p.pos.z)<36){rescue(p,m[i]);return;}
  if(p.weak>0)return;
  if(p.job==='g'){
    if(p.fireCd>0)return;b=bestThreat(p);if(b){shoot(p,b.k,b.i);return;}
    if(p.rope){release(p);return;}
    if(Math.hypot(p.pos.x,p.pos.z)>RR+9){fireAt(p,0,0);return;}
    p.fireCd=0.4;say(p,'Nothing close enough to shoot');return;
  }
  if(p.fireCd>0)return;
  if(p.rope){release(p);say(p,'Released');return;}
  if(D.lock){var k=seamNear(p.pos.x,p.pos.z,99);if(k>=0)fireAt(p,SEAM[k].x*0.9,SEAM[k].z*0.9);return;}
  if(!D.falling&&!D.cap){var r=fireAt(p,D.pos.x,D.pos.z);if(r!=='d')say(p,'No clear line to the diamond');}
}
function doAct(p,k,i,x,z){
  if(state!=='play'||!LV.jobs)return;
  if(k==='b')autoAct(p);else if(k==='w')swapAsk(p);else if(k==='p')rescue(p,players[i|0]);else shoot(p,k,i|0,x,z);
}
/* what you press on your own device */
function act(k,i,x,z){if(state!=='play')return;if(NET.role==='client')send({t:'a',k:k,i:i|0,x:r2(x||0),z:r2(z||0)});else doAct(ME(),k,i,x,z);}

/* ---------- once a physics step, on the host ---------- */
function jobInput(p,dt){
  /* returns how much of the thrust works */
  if(p.sw>0)p.sw-=dt;if(p.aimT>0)p.aimT-=dt;
  var r=Math.hypot(p.pos.x,p.pos.z);
  if(p.tum>0){p.tum-=dt;if(p.tum<=0)p.weak=3.2;else if(p.tum<0.9&&r<RR+1.4)p.tum=0;return 0;}
  if(p.weak>0){p.weak-=dt;if(r<RR+1.6||Math.hypot(p.vel.x,p.vel.z)<1.5)p.weak=0;return 0.55;}
  return 1;
}
function jobStep(dt){
  if(!LV.jobs)return;var i,p,work=false;
  if(JB.cd>0)JB.cd-=dt;
  for(i=0;i<players.length;i++){p=players[i];
    if(jobOff(p)){p.off=1;p.respawn=9;p.g.visible=false;release(p);continue;}else if(p.off){p.off=0;p.respawn=0.1;}
    if(p.jam>0){p.jam-=dt;if(p.jam<=0){p.heat=0;say(p,'Drill\'s cool again');}}
    else if(p.drill<0)p.heat=Math.max(0,p.heat-dt*0.22);
    if(p.drill>=0||(p.rope&&p.rope.type==='d'))work=true;
    if(LV.alt&&p.respawn<=0)collideStatic(p,JB.ax,JB.az,JB.ar,0.2);
  }
  if(LV.alt&&hzLive()&&!D.pop)collideStatic(D,JB.ax,JB.az,JB.ar,0.2);
  JB.am=Math.min(AMMAX,JB.am+dt*(work?0.62:0.16));
  foeStep(dt);if(state!=='play')return;
  if(LV.hp){if(!D.lock&&!JB.pop&&!D.falling&&!D.cap){var dv=Math.hypot(D.vel.x-JB.pv.x,D.vel.z-JB.pv.z);if(dv>LV.hard)gemHurt('',dv);if(state!=='play')return;}
    JB.pop=D.lock||D.pop;JB.pv.x=D.vel.x;JB.pv.z=D.vel.z;}
}
/* heat and accuracy: called while the drill is biting. Returns how fast it cuts. */
function drillRate(p,q,dt){
  if(!LV.jobs)return 1;
  var tx=Math.cos(q.a),tz=Math.sin(q.a),off=Math.abs((p.pos.x-q.x)*tx+(p.pos.z-q.z)*tz);p.spot=off<0.62;
  p.heat+=dt*(p.spot?0.115:0.23);
  if(p.heat>=1){p.heat=1;p.jam=3;p.drill=-1;doFx(4,q.x,1,q.z);tellP(p,'Drill overheated! SWAP, or let it cool',0.5,0);say(gunner(),'Their drill has jammed. SWAP?');return 0;}
  return LV.acc?(p.spot?1.35:0.6):(p.spot?1.15:0.8);
}
/* seams creep along the rock on later levels, so the drill has to follow */
function seamMove(){
  if(!LV.acc)return;for(var k=0;k<SEAM.length;k++){var q=SEAM[k];if(q.pr>=1||q.gold)continue;q.a=q.a0+LV.acc*Math.sin(t*1.15+k*2.1);q.x=RR*Math.sin(q.a);q.z=-RR*Math.cos(q.a);}
}
function seqNext(){for(var k=0;k<SEAM.length;k++)if(SEAM[k].pr<1&&!SEAM[k].gold)return k;return -1;}
/* returns true if this seam must not be drilled yet: it kicks */
function wrongSeam(p,k){
  if(!LV.seq||SEAM[k].gold||k===seqNext())return false;
  var l=Math.hypot(p.pos.x,p.pos.z)||1;p.vel.x+=p.pos.x/l*9;p.vel.z+=p.pos.z/l*9;p.heat=Math.min(0.95,(p.heat||0)+0.25);doFx(2,SEAM[k].x,1,SEAM[k].z);tellP(p,'Wrong order! It kicks. Find the bright seam',0.7,0.1);return true;
}

/* ---------- bots with a job ---------- */
function botAny(p,dt){return LV.jobs?jobBot(p,dt):botInput(p,dt);}
function fly(p,x,z,k){var dx=x-p.pos.x-p.vel.x*0.45,dz=z-p.pos.z-p.vel.z*0.45,l=Math.hypot(dx,dz);if(l<0.4)return V(0,0);var g=Math.min(1,l*0.5)*(k||1);return V(dx/l*g,dz/l*g);}
function jobBot(p,dt){
  var m=crewMates(p),i,b,r=Math.hypot(p.pos.x,p.pos.z),slack=hzIdle>5&&p!==ME()&&!p.remote;
  if(p.tum>0||p.weak>0)return V(-p.pos.x/r,-p.pos.z/r);
  for(i=0;i<m.length;i++)if(inTrouble(m[i])){p.bt=(p.bt||0)+dt;if(p.bt>0.75&&!(p.rope&&p.rope.type==='p')){p.bt=0;rescue(p,m[i]);}}
  if(p.rope&&p.rope.type==='p')return V(0,0);
  if(p.job==='d'){
    if(p.jam>0&&p.respawn<=0)return V(0,0);
    if(D.lock&&!slack&&r>RR+7)return fly(p,p.pos.x/r*(RR+2),p.pos.z/r*(RR+2));
    /* carry a cracked stone gently */
    b=botInput(p,dt);if(LV.hp&&p.rope&&p.rope.type==='d'&&Math.hypot(D.vel.x,D.vel.z)>3.4){b.x*=0.1;b.z*=0.1;}return b;
  }
  p.bc-=dt;if(p.bc<=0&&!slack){p.bc=0.3;b=bestThreat(p);if(b&&JB.am>=1){shoot(p,b.k,b.i);p.bc=p===ME()||p.remote?0.45:0.7+rnd()*0.7;}}
  if(p.rope)release(p);
  var g=digger(),q=g.respawn>0?D:g,l=Math.hypot(q.pos.x,q.pos.z)||1,sd=p===players[0]?-1:1,x,z;
  if(D.lock){var a=Math.atan2(q.pos.x,-q.pos.z)+sd*0.5;x=(RR+3.6)*Math.sin(a);z=-(RR+3.6)*Math.cos(a);
    var pa=Math.atan2(p.pos.x,-p.pos.z),da=a-pa;da-=Math.round(da/6.2832)*6.2832;if(Math.abs(da)>0.9){a=pa+(da<0?-0.8:0.8);x=(RR+3.8)*Math.sin(a);z=-(RR+3.8)*Math.cos(a);}}
  else{var ux=SH.x-D.pos.x,uz=SH.z-D.pos.z,ul=Math.hypot(ux,uz)||1;ux/=ul;uz/=ul;x=D.pos.x-uz*sd*(D.r+4.5)+ux*2;z=D.pos.z+ux*sd*(D.r+4.5)+uz*2;l=Math.hypot(x,z);if(l<RR+2.5){x*=(RR+2.5)/l;z*=(RR+2.5)/l;}}
  return fly(p,x,z);
}

/* ---------- co-op: one message for everything above ---------- */
var jobNetT=0;
function jobSend(now){
  if(!LV.jobs||now-jobNetT<100)return;jobNetT=now;
  var f=[],i,e,b=0,s=0;for(i=0;i<EN.length;i++){e=EN[i];if(e.on)f.push([i,e.k,r2(e.x),r2(e.z),e.st,e.hp,e.ti]);}
  for(i=0;i<3;i++){if(players[i].jam>0)b|=1<<i;if(players[i].sw>0)s|=1<<i;if(players[i].spot)b|=8<<i;}
  send({t:'e',j:players.map(function(p){return p.job;}).join(''),a:Math.round(JB.am*10),h:players.map(function(p){return Math.round((p.heat||0)*100);}),b:b,s:s,c:JB.cd>0?1:0,p:RUN.on?RUN.val:D.hp,g:JB.gold,f:f});
}
function jobRecv(d){
  if(!LV.jobs||state!=='play')return;var i,e,q,now=performance.now(),j=String(d.j||'');
  for(i=0;i<3;i++){var p=players[i];if(j[i]==='d'||j[i]==='g')p.job=j[i];p.heat=num(d.h&&d.h[i],0,100)/100;p.jam=(d.b>>i)&1;p.spot=!!((d.b>>(i+3))&1);p.sw=(d.s>>i)&1;}
  JB.am=num(d.a,0,100)/10;JB.cd=num(d.c,0,9);if(RUN.on)RUN.val=num(d.p,0,1e8);else D.hp=num(d.p,0,9)|0;JB.gold=num(d.g,0,1);
  if(Array.isArray(d.f))for(i=0;i<d.f.length&&i<EN.length;i++){q=d.f[i];if(!Array.isArray(q))continue;e=EN[q[0]|0];if(!e)continue;var was=e.on&&e.k===(q[1]|0);
    e.on=true;e.k=num(q[1],0,2)|0;e.nx=num(q[2],-90,90);e.nz=num(q[3],-90,90);if(!was){e.x=e.nx;e.z=e.nz;showFoe(e);}e.st=num(q[4],0,2)|0;if(num(q[5],0,9)<e.hp)e.hit=1;e.hp=num(q[5],0,9);e.ti=num(q[6],-1,2)|0;e.seen=now;}
}
function jobSmooth(dt){var now=performance.now(),k=Math.min(1,11*dt);for(var i=0;i<EN.length;i++){var e=EN[i];if(!e.on)continue;if(now-e.seen>450){killFoe(e);continue;}e.x+=(e.nx-e.x)*k;e.z+=(e.nz-e.z)*k;}}

/* ---------- looks and buttons, once a frame for everyone ---------- */
var jobV=new THREE.Vector3(),actHold=false,actT=0,jobSeen={};
function jobScr(x,y,z){jobV.set(x,y,z);W.localToWorld(jobV);jobV.project(cam);return jobV.z>1?null:[(jobV.x+1)/2*window.innerWidth,(1-jobV.y)/2*window.innerHeight];}
/* what did that tap land on? Generous for small, fast things. Returns true if it was dealt with. */
function jobTap(x,y){
  if(!LV.jobs)return false;W.updateMatrixWorld(true);cam.updateMatrixWorld(true);
  if(ME().ghost){act('b');return true;}
  var me=ME(),best=null,bd=1e9,i,s,d,pick=function(px,k,j,lim){if(!px)return;d=Math.hypot(px[0]-x,px[1]-y);if(d<lim&&d<bd){bd=d;best=[k,j];}};
  crewMates(me).forEach(function(q){if(inTrouble(q))pick(jobScr(q.pos.x,1,q.pos.z),'p',players.indexOf(q),90);});if(best){act('p',best[1]);return true;}
  if(me.weak>0||me.tum>0){toast('Your line is jammed! Steer for the rock');return true;}
  if(me.job!=='g'){/* a loose diamond moves, so a near miss still counts */
    if(!D.lock&&!D.falling&&!D.cap&&!(me.rope&&me.rope.type==='d')){pick(jobScr(D.pos.x,1.1,D.pos.z),'h',0,75);if(best){humanFire(D.pos.x,D.pos.z);return true;}}
    return false;}
  for(i=0;i<EN.length;i++)if(EN[i].on)pick(jobScr(EN[i].x,1,EN[i].z),'e',i,62);
  for(i=0;i<inc.length;i++)if(inc[i].on){pick(jobScr(inc[i].x,inc[i].y,inc[i].z),'r',i,62);if(inc[i].ring.visible)pick(jobScr(inc[i].ring.position.x,0,inc[i].ring.position.z),'r',i,46);}
  if(best){act(best[0],best[1]);return true;}
  crewMates(me).forEach(function(q){if(q.respawn<=0)pick(jobScr(q.pos.x,1,q.pos.z),'m',players.indexOf(q),34);});
  if(D.lock&&LV.blast)for(i=0;i<SEAM.length;i++)if(SEAM[i].pr<1)pick(jobScr(SEAM[i].x*1.05,0.95,SEAM[i].z*1.05),'s',i,44);
  if(best){act(best[0],best[1]);return true;}
  return false;
}
function setTxt(id,v){if(jobSeen[id]!==v){jobSeen[id]=v;$(id).textContent=v;}}
function setCls(id,c,v){v=!!v;if(jobSeen[id+c]!==v){jobSeen[id+c]=v;$(id).classList.toggle(c,v);}}
function jobSync(dt){
  var i,e,on=!!LV.jobs&&state==='play',me=ME(),b;
  for(i=0;i<BOLT.length;i++){b=BOLT[i];if(b.u>0){b.u-=dt*7;b.m.visible=b.u>0;b.m.material.opacity=Math.max(0,b.u);}else b.m.visible=false;}
  for(i=0;i<EN.length;i++){e=EN[i];if(!e.on){continue;}
    if(state==='menu'){killFoe(e);continue;}
    e.hit*=Math.exp(-6*dt);e.g.position.set(e.x,0.25*Math.sin(camClock*2+i*2),e.z);e.g.scale.setScalar((e.k===0?1.15:1)*(1+0.35*e.hit)*(e.k===0&&e.st===1?1+0.1*Math.sin(camClock*16):1));
    var m=e.ms[e.k];if(e.k===2){m.rotation.y+=dt*0.7;e.ring.material.opacity=0.35+0.3*Math.sin(camClock*5+i);}
    else{var fx=e.k===1?D.pos.x:(players[e.ti]?players[e.ti].pos.x:0),fz=e.k===1?D.pos.z:(players[e.ti]?players[e.ti].pos.z:0);m.rotation.y=Math.atan2(fx-e.x,fz-e.z);if(e.k===0)m.rotation.x=0.15*Math.sin(camClock*7+i);}
    e.ln.visible=e.k===1&&e.st===1;if(e.ln.visible){var a=e.ln.geometry.attributes.position.array;a[0]=e.x;a[1]=1;a[2]=e.z;a[3]=D.pos.x;a[4]=1;a[5]=D.pos.z;e.ln.geometry.attributes.position.needsUpdate=true;}}
  ghostSync();
  /* the moments worth keeping: somebody has just been launched */
  for(i=0;i<players.length;i++){var tq=players[i].tum>0;if(tq&&!players[i].was&&state==='play')clipMark(players[i]===ME()?3:2,'KNOCKED INTO SPACE');players[i].was=tq;}
  for(i=0;i<players.length;i++)if(players[i].tum>0&&!CALM)players[i].g.rotation.set(camClock*7+i,camClock*5,camClock*6);
  if(altM.visible)altM.rotation.y+=0;
  setCls('acts','on',on&&!PAUSED);if(!on)return;
  /* the diamond flushes red when it is hurt */
  var hu=Math.max(0,1-(camClock-(JB.flash||-9))*1.6);if(wlGem.edge)wlGem.edge.material.opacity=0.16+0.84*hu;
  var g=me.job==='g',tr=false;crewMates(me).forEach(function(q){if(inTrouble(q)&&Math.hypot(q.pos.x-me.pos.x,q.pos.z-me.pos.z)<36)tr=true;});if(me.rope&&me.rope.type==='p')tr=false;
  var down=me.respawn>0||me.tum>0||me.weak>0,hk=me.rope&&me.rope.type==='d';
  var gh=me.ghost&&me.respawn>0;if(gh)down=false;
  setTxt('actT',gh?'BOO!':down?'HELP!':tr?'CATCH':g?'FIRE':hk?'LET GO':me.jam>0?'JAMMED':D.lock?'LINE':'HOOK');
  setTxt('actS',gh?'back in a bit':g?Math.floor(JB.am)+' shots':D.lock?'heat '+Math.round((me.heat||0)*100)+'%':'');setTxt('jobN',gh?'GHOST':g?'GUNNER':'DIGGER');
  setCls('actB','hot',tr&&!down);setCls('actB','gun',g);setCls('actB','bad',!gh&&down||!gh&&(g?JB.am<1:me.jam>0));
  var v=g?JB.am/AMMAX:(me.jam>0?1:me.heat||0);v=Math.round(v*50)*2;if(jobSeen.v!==v){jobSeen.v=v;$('actB').style.setProperty('--v',v);}
  var ask=crewMates(me).some(function(q){return q.sw>0;});setCls('swapB','hot',ask);setCls('swapB','bad',JB.cd>0);setTxt('swapT',me.sw>0?'ASKED':'SWAP');
  if(RUN.on){runSync();}else{setTxt('aboard','');
  var hp='';if(LV.hp)for(i=0;i<LV.hp;i++)hp+=i<D.hp?'\u25C6':'\u25C7';setTxt('gemHp',hp);}
  if((actHold||K.Space)&&g&&!down){actT-=dt;if(actT<=0){actT=0.24;act('b');}}
}
(function(){
  var a=$('actB'),s=$('swapB');
  a.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();actHold=true;actT=0.34;act('b');});
  ['pointerup','pointercancel','pointerleave'].forEach(function(n){a.addEventListener(n,function(){actHold=false;});});
  s.addEventListener('pointerdown',function(e){e.preventDefault();e.stopPropagation();act('w');});
  window.addEventListener('blur',function(){actHold=false;});
})();
/* what level 1 teaches, for each job */
function jobLine(m){
  var q=coachTouch,mate=crewMates(m).some(inTrouble);
  if(m.tum>0)return 'Knocked into space! Your partner can catch you';
  if(m.weak>0)return 'Your jets are spluttering. Steer back to the rock!';
  if(m.respawn>0)return m.ghost?'You\'re a ghost! Fly about and press BOO to scare rocks away':'Gone! Back in a moment';
  if(mate)return (q?'Press':'Press Space or')+' CATCH to throw them a line!';
  if(D.cap||D.falling)return '';
  if(m.job==='g'){
    if(D.lock)return JB.told&&JB.told.kill?'Good shot. The gun fills up while they drill':'You guard the Digger. '+(q?'Tap':'Click')+' a rock with a red ring, or press FIRE';
    return 'Now escort them. Keep the way to the ship clear';
  }
  if(m.jam>0)return 'Too hot! Press SWAP to trade kit and cool it';
  if(D.lock){
    if(m.drill>=0)return m.spot?'Dead centre. That cuts fastest':'Slide to the middle of the ring: off-centre it overheats';
    if(LV.gold&&!JB.gold&&drillPct()>0.45)return 'The gold seam round the back pays extra. Get it before the last blue one?';
    return q?'Drag to fly. Push into a glowing seam to drill it':'WASD to fly. Push into a glowing seam to drill it';
  }
  if(m.rope&&m.rope.type==='d')return 'Hooked! Fly to the ship and drag it in';
  return 'It\'s loose! '+(q?'Press HOOK':'Press Space or HOOK')+' to harpoon it';
}
