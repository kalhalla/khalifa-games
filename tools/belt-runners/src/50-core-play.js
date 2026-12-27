/* ---------- harpoon ---------- */
function release(p){p.rope=null;}
/* a small arrow over your own astronaut, drawn through everything, so you never lose yourself behind the diamond */
var meMark=(function(){
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-0.72,0.72,-0.01,0.72,0.72,-0.01,0,-0.28,-0.01,-0.5,0.6,0,0.5,0.6,0,0,0,0]),3));g.setAttribute('color',new THREE.BufferAttribute(new Float32Array([0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1]),3));
  var m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd54a,vertexColors:true,side:THREE.DoubleSide,transparent:true,opacity:1,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));m.renderOrder=20;scene.add(m);return m;
})();
function fireAt(p,tx,tz){
  if(p.fireCd>0)return false;
  if(p.tum>0||p.weak>0)return false;
  p.fireCd=0.45;var rg=reachOf(p);sfx('fire',p.pos.x,p.pos.z);
  var dx=tx-p.pos.x,dz=tz-p.pos.z,dl=Math.hypot(dx,dz)||1;dx/=dl;dz/=dl;
  var best=1e9,type=null;
  function test(cx,cz,cr,ty){
    var ox=cx-p.pos.x,oz=cz-p.pos.z,tt=ox*dx+oz*dz;
    if(tt<0)return;
    var d2=ox*ox+oz*oz-tt*tt;if(d2>cr*cr)return;
    var t0=tt-Math.sqrt(cr*cr-d2);
    if(t0<0||t0>rg||t0>=best)return;
    best=t0;type=ty;
  }
  if(!D.falling&&!D.cap)test(D.pos.x,D.pos.z,D.r,'d');
  shipWalls(function(cx,cz,cr){test(cx,cz,cr,'h');});
  test(0,0,RR,'s');
  release(p);
  if(type==='d'&&!isDig(p)){p.fireCd=0;shoot(p,'d',0);return 'k';}
  if(!type&&!isDig(p)){p.fireCd=0;shoot(p,'n',0,tx,tz);return 'k';}
  if(type==='d'&&D.lock){p.flash=0.15;p.fx=p.pos.x+dx*best;p.fz=p.pos.z+dz*best;doFx(3,p.fx,1,p.fz);tellP(p,'Stuck fast. Drill the glowing seams first',0,0);return 'k';}
  if(!type){p.flash=0.15;p.fx=p.pos.x+dx*rg;p.fz=p.pos.z+dz*rg;return false;}
  p.rid=(p.rid||0)+1;
  var hx=p.pos.x+dx*best,hz=p.pos.z+dz*best;
  if(type==='d'){
    var rx=hx-D.pos.x,rz=hz-D.pos.z,c=Math.cos(-D.ang),s=Math.sin(-D.ang);
    p.rope={type:'d',ox:rx*c-rz*s,oz:rx*s+rz*c,rest:best,t0:t,dur:Math.max(0.08,best/70),puffed:false};
  }else{
    p.rope={type:'s',ax:hx,az:hz,rest:best,t0:t,dur:Math.max(0.08,best/70),puffed:false};
    if(type==='h'){var lc=shipLocal(hx,hz);p.rope.sh=1;p.rope.lx=lc[0];p.rope.lz=lc[1];}
  }
  return type;
}

/* ---------- input: drag to thrust, tap to harpoon ---------- */
var K={},stickV=V(0,0),toastT=0,hinted=false;
/* in portrait the hint sits at the top too, so in play messages drop below it */
function placeToast(){var ch=state==='play'&&!PAUSED?$('coach').getBoundingClientRect():null;$('toast').style.top=ch&&ch.height&&ch.top<window.innerHeight/2?(ch.bottom+8)+'px':'';}
function hush(){toastT=0;$('toast').classList.remove('on');}
function toast(s,secs){var t=$('toast');
placeToast();t.textContent=s;t.classList.add('on');toastT=secs||1.8;}
var ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hitV=new THREE.Vector3(),ndc=new THREE.Vector2();
function humanFire(cx,cz){
  if(state!=='play')return;
  var p=ME();if(p.respawn>0)return;
  if(NET.role==='client'){sfx('fire',players[NET.me].pos.x,players[NET.me].pos.z);send({t:'f',x:r2(cx),z:r2(cz)});return;}
  var r=fireAt(p,cx,cz);
  if(r==='d'&&!hinted){hinted=true;toast('Hooked! Thrust away from it to haul');}
  else if(r==='s')toast('Anchored: reeling in');
  else if(r===false&&p.fireCd>0.4)toast('Missed');
}
function fireAtScreen(x,y){
  if(jobTap(x,y))return;
  ndc.set((x/window.innerWidth)*2-1,-(y/window.innerHeight)*2+1);
  ray.setFromCamera(ndc,cam);
  var hits=ray.intersectObjects([D.mesh,shipG,rock],true),tg=null;
  if(hits.length){
    for(var q=hits[0].object;q&&!tg;q=q.parent){
      if(q===D.mesh)tg=V(D.pos.x,D.pos.z);
      else if(q===shipG){var bw=null,bd=1e9;shipWalls(function(cx,cz){var dd=Math.hypot(cx-players[NET.me].pos.x,cz-players[NET.me].pos.z);if(dd<bd){bd=dd;bw=V(cx,cz);}});tg=bw;}
      else if(q===rock){tg=V(0,0);if(D.lock){W.updateMatrixWorld(true);var hp=W.worldToLocal(hits[0].point.clone()),sn=seamNear(hp.x,hp.z,2.4);if(sn>=0)tg=V(SEAM[sn].x*0.9,SEAM[sn].z*0.9);}}
    }
  }
  if(tg){humanFire(tg.x,tg.z);return;}
  W.updateMatrixWorld(true);
  var lr=ray.ray.clone().applyMatrix4(new THREE.Matrix4().copy(W.matrixWorld).invert());
  if(lr.intersectPlane(plane,hitV))humanFire(hitV.x,hitV.z);
}
window.addEventListener('keydown',function(e){
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.code)>=0)e.preventDefault();
  if(e.code==='Space'&&!K.Space){
    var p=ME();
    if(LV.jobs){act('b');actT=0.34;}
    else if(p.rope&&state==='play'){if(NET.role==='client')send({t:'r'});else release(p);toast('Released');}
    else if(D.lock){var sk=seamNear(p.pos.x,p.pos.z,99);if(sk>=0)humanFire(SEAM[sk].x,SEAM[sk].z);}
    else humanFire(D.pos.x,D.pos.z);
  }
  if(LV.jobs&&(e.code==='KeyF'||e.code==='KeyR')&&!K[e.code])act('w');
  K[e.code]=true;
});
window.addEventListener('keyup',function(e){K[e.code]=false;});
var zone=$('zone'),stick=$('stick'),knob=$('knob'),sid=null,so=V(0,0),st=0,moved=0;
function readInput(){
  var ix=((K.ArrowRight||K.KeyD)?1:0)-((K.ArrowLeft||K.KeyA)?1:0),iz=((K.ArrowDown||K.KeyS)?1:0)-((K.ArrowUp||K.KeyW)?1:0);
  var sm=Math.hypot(stickV.x,stickV.z);
  if(sm>0.25&&moved>14){var k=Math.min(1,(sm-0.25)/0.55)/sm;ix+=stickV.x*k;iz+=stickV.z*k;}
  var cy=Math.cos(camYaw),sy=Math.sin(camYaw);
  return {x:ix*cy+iz*sy,z:-ix*sy+iz*cy};
}
function updStick(e){
  if(e.pointerId!==sid)return;
  var mx=60,dx=e.clientX-so.x,dz=e.clientY-so.z,m=Math.hypot(dx,dz);
  moved=Math.max(moved,m);
  if(m>mx){dx*=mx/m;dz*=mx/m;}
  stickV.x=dx/mx;stickV.z=dz/mx;
  if(moved>14){stick.style.display='block';}
  knob.style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dz+'px))';
}
function endStick(e){
  if(e.pointerId!==sid)return;
  var tap=(performance.now()-st<260)&&moved<14;
  sid=null;stickV.x=0;stickV.z=0;stick.style.display='none';
  if(tap&&e.type==='pointerup')fireAtScreen(e.clientX,e.clientY);
}
zone.addEventListener('pointerdown',function(e){
  if(e.button===2)return;
  if(sid!==null){if(!e.isPrimary)return;stickV.x=stickV.z=0;} /* a new first finger means the old one is gone, even if the phone never said so */
  sid=e.pointerId;oid=null;so=V(e.clientX,e.clientY);st=performance.now();moved=0;
  stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px';
  try{zone.setPointerCapture(e.pointerId);}catch(_){}
});
zone.addEventListener('pointermove',function(e){if(e.pointerId===sid)updStick(e);});
var oid=null,oLast=V(0,0),oT=0,oM=0;
function orbitStart(e){oid=e.pointerId;oT=performance.now();oM=e.button===2?99:0;oLast=V(e.clientX,e.clientY);camManual=5;try{zone.setPointerCapture(e.pointerId);}catch(_){}}
zone.addEventListener('pointerdown',function(e){
  if(e.button===2||(sid!==null&&e.pointerId!==sid&&oid===null))orbitStart(e);
},true);
zone.addEventListener('pointermove',function(e){
  if(e.pointerId!==oid)return;
  oM+=Math.hypot(e.clientX-oLast.x,e.clientY-oLast.z);if(oM<12){oLast=V(e.clientX,e.clientY);return;}
  camYawM-=(e.clientX-oLast.x)*0.008;camPitchM=Math.max(-0.65,Math.min(0.5,camPitchM+(e.clientY-oLast.z)*0.006));
  oLast=V(e.clientX,e.clientY);camManual=5;
});
/* a quick tap with a second finger harpoons or shoots, so you can fly and fire at once */
function orbitEnd(e){if(e.pointerId===oid){oid=null;if(e.type==='pointerup'&&oM<12&&performance.now()-oT<280)fireAtScreen(e.clientX,e.clientY);}}
zone.addEventListener('pointerup',orbitEnd);zone.addEventListener('pointercancel',orbitEnd);
zone.addEventListener('contextmenu',function(e){e.preventDefault();});
zone.addEventListener('wheel',function(e){e.preventDefault();camZoomU=Math.max(0.55,Math.min(1.8,camZoomU*(1+e.deltaY*0.001)));camManual=5;},{passive:false});
zone.addEventListener('pointerup',endStick);
zone.addEventListener('pointercancel',endStick);

/* ---------- physics helpers ---------- */
function collide(a,b,rest){
  var dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz)||1e-3,min=a.r+b.r;
  if(d>=min)return;
  var nx=dx/d,nz=dz/d,ov=min-d,ia=1/a.m,ib=1/b.m,is=ia+ib;
  a.pos.x-=nx*ov*ia/is;a.pos.z-=nz*ov*ia/is;
  b.pos.x+=nx*ov*ib/is;b.pos.z+=nz*ov*ib/is;
  var rv=(b.vel.x-a.vel.x)*nx+(b.vel.z-a.vel.z)*nz;
  if(rv<0){
    var j=-(1+rest)*rv/is;
    a.vel.x-=j*nx*ia;a.vel.z-=j*nz*ia;
    b.vel.x+=j*nx*ib;b.vel.z+=j*nz*ib;
  }
}
function collideStatic(b,cx,cz,cr,rest){
  var dx=b.pos.x-cx,dz=b.pos.z-cz,d=Math.hypot(dx,dz)||1e-3,min=cr+b.r;
  if(d>=min)return;
  var nx=dx/d,nz=dz/d;
  b.pos.x=cx+nx*min;b.pos.z=cz+nz*min;
  var vn=b.vel.x*nx+b.vel.z*nz;
  if(vn<0){b.vel.x-=(1+rest)*vn*nx;b.vel.z-=(1+rest)*vn*nz;}
}
function gravity(b,dt,k){
  var d=Math.hypot(b.pos.x,b.pos.z);
  if(d>0.5&&d<18){var a=GRAV*k*dt;b.vel.x-=b.pos.x/d*a;b.vel.z-=b.pos.z/d*a;}
}

/* ---------- drilling ----------
   The diamond starts half buried. Seams glow on the rock beside it; push into one and the drill bites. The drill bucks sideways,
   so you steer to stay on it. When every seam has cracked the diamond bursts out, and only then will a harpoon hold. */
var SEAM=[],BOTDRILL=0.4,DRILLW=[1,1,1.3,1.6],REACH=1.5,BUCK=6;
function angOf(x,z){return Math.atan2(x,-z);}
function setSeams(){
  SEAM=[];var n=LV.seams||2,base=Math.asin(Math.min(0.95,(D.r+1.05)/(RR+0.6))),k,a;
  function put(a,site,gold){SEAM.push({a:a,a0:a,x:RR*Math.sin(a),z:-RR*Math.cos(a),pr:0,hot:0,site:site,gold:gold});}
  for(k=0;k<n;k++)put((k%2?1:-1)*(base+(k>>1)*0.5),0,0);
  if(LV.alt){base=Math.asin(Math.min(0.95,(LV.alt.r+1.05)/(RR+0.6)));for(k=0;k<LV.alt.seams;k++)put(LV.alt.a+(k%2?1:-1)*(base+(k>>1)*0.5),1,0);}
  if(LV.gold)put(LV.gold,0,1);
}
function sitePct(s){var u=0,n=0;for(var i=0;i<SEAM.length;i++)if(!SEAM[i].gold&&(SEAM[i].site||0)===s){u+=SEAM[i].pr;n++;}return n?u/n:0;}
function drillPct(){return SEAM.length?Math.max(sitePct(0),sitePct(1)):1;}
function seamNear(x,z,lim){var b=-1,bd=lim;for(var i=0;i<SEAM.length;i++){if(SEAM[i].pr>=1)continue;var d=Math.hypot(SEAM[i].x-x,SEAM[i].z-z);if(d<bd){bd=d;b=i;}}return b;}
function drillStep(p,i,dt){
  p.drill=-1;p.spot=false;if(!D.lock||p.respawn>0||p.jam>0||p.tum>0)return;
  var k=seamNear(p.pos.x,p.pos.z,REACH);if(k<0)return;
  var l=Math.hypot(p.pos.x,p.pos.z)||1,nx=p.pos.x/l,nz=p.pos.z/l;
  if(-(p.input.x*nx+p.input.z*nz)<0.3)return;
  var q=SEAM[k],person=p===ME()||p.remote;
  if(!isDig(p)){p.nag2=(p.nag2||0)-dt;if(p.nag2<=0){p.nag2=3;tellP(p,'You have the gun. Only the Digger can drill',0,0);}return;}
  if(wrongSeam(p,k))return;
  p.drill=k;var rate=drillRate(p,q,dt);if(p.drill<0)return;
  q.pr=Math.min(1,q.pr+dt*rate*(person?1+0.15*upv(p,'drill'):(LV.jobs?0.75:BOTDRILL)*(1+0.2*upv(players[0],'crew')))/((LV.work||3)*(q.site?1.5:1)*(LV.jobs?(people()>2?1.5:1):DRILLW[people()])));
  var bk=BUCK*(TIER===0&&!DAILY.on?0.45:1)*(Math.sin(t*2.3+i*2)+0.6*Math.sin(t*3.9+i*5));
  p.vel.x+=(-nz*bk+nx*2)*dt;p.vel.z+=(nx*bk+nz*2)*dt;
  if(q.pr>=1)seamDone(k,p);
}
function seamDone(k,p){
  var q=SEAM[k];doFx(6,q.x*1.05,1,q.z*1.05);
  if(q.gold){JB.gold=1;sayAll('GOLD! 60 credits if you deliver',0.4);return;}
  if(sitePct(q.site||0)>=1){takeSite(q.site||0);breakFree();}else tellP(p,'Seam cracked!',0.4,0);
}
/* a passing rock that strikes the buried diamond does some of the work */
function rockHelps(){var k=seamNear(D.pos.x,D.pos.z,99);if(k<0)return;SEAM[k].pr=Math.min(1,SEAM[k].pr+0.35);toast('Lucky hit! That rock cracked a seam');if(sitePct(SEAM[k].site||0)>=1){takeSite(SEAM[k].site||0);breakFree();}}
function breakFree(){
  var fl=Math.hypot(D.pos.x,D.pos.z)||1;D.lock=false;D.pop=true;D.vel=V(D.pos.x/fl*4.5,D.pos.z/fl*4.5);D.av=0.9;
  for(var i=0;i<players.length;i++){players[i].drill=-1;players[i].nag=0;}
  try{if(window.kgEvent)window.kgEvent('free',(DAILY.on?'D':'L'+(playLv+1))+'-'+NET.role+'-'+Math.round(t));}catch(_){}
  freeFx();
}
function freeFx(){
  var a,k;sfx('crunch',D.pos.x,D.pos.z);sfx('free',D.pos.x,D.pos.z);shake=Math.max(shake,1.3);slowT=0.25;
  burst(D.pos.x,1,D.pos.z,40,9,0.9,1,0.75,0.35);burst(D.pos.x,1,D.pos.z,26,6,1.1,dLight.color.r,dLight.color.g,dLight.color.b);
  puffs(D.pos.x,1,D.pos.z+1,16,5,1.7,wlRockTone[0],wlRockTone[1],wlRockTone[2],1.7);
  for(k=0;k<8;k++)spawnDebris(false,D.pos.x,D.pos.z);
  toast(LV.jobs&&ME().job==='g'?'It\'s loose! Cover them':'It\'s loose! Harpoon it',2.6);
}
/* bots: share the seams out, fly round the diamond rather than into it, then lean in */
function botDrill(p){
  var i,k,best=-1,bc=1e9,pa=angOf(p.pos.x,p.pos.z),me=players.indexOf(p);
  for(k=0;k<SEAM.length;k++){if(SEAM[k].pr>=1||SEAM[k].gold||(LV.seq&&k!==seqNext())||(LV.alt&&(SEAM[k].site||0)!==(LV.pick||sitePct(1)>sitePct(0)?1:0)))continue;
    var c=Math.hypot(SEAM[k].x-p.pos.x,SEAM[k].z-p.pos.z)-(p.sk===k?1.5:0);
    for(i=0;i<players.length;i++)if(i!==me&&players[i].respawn<=0&&(players[i].drill===k||(players[i].sk===k&&i<me)))c+=7;
    if(c<bc){bc=c;best=k;}}
  p.sk=best;if(best<0)return V(0,0);
  var q=SEAM[best],da=q.a-pa,l=Math.hypot(p.pos.x,p.pos.z)||1,tx,tz;if(p.rope)release(p);
  da-=Math.round(da/6.2832)*6.2832;
  if(Math.abs(da)*l<1.0&&l<RR+2.2){
    var nx=p.pos.x/l,nz=p.pos.z/l,vt=p.vel.x*-nz+p.vel.z*nx,w=Math.max(-0.9,Math.min(0.9,da*l*1.6-vt*0.35));
    return V(-nx-nz*w,-nz+nx*w);
  }
  var ca=q.site?LV.alt.a:0,sr=q.site?LV.alt.r:D.r,ra=pa-ca;ra-=Math.round(ra/6.2832)*6.2832;
  var cross=ra*(q.a-ca)<0&&Math.abs(ra)<1.5,ga=cross?pa+Math.max(-0.6,Math.min(0.6,da)):pa+Math.max(-0.5,Math.min(0.5,da)),gr=cross?RR+sr+1.8:RR+1.2;
  if(cross&&l<gr-0.8&&Math.abs(ra)<0.75)ga=pa;
  tx=gr*Math.sin(ga)-p.pos.x-p.vel.x*0.35;tz=-gr*Math.cos(ga)-p.pos.z-p.vel.z*0.35;l=Math.hypot(tx,tz)||1;var g=Math.min(1,l);
  return V(tx/l*g,tz/l*g);
}

/* ---------- bots ---------- */
/* On the rope, each bot pulls with a set share (LV.crew) of the asteroid's grip on the diamond. Two shares come to less than one,
   so bots can hold the diamond steady but only a person can break it loose. Off the rope they fly at full strength. */
var CREW=0.45,STEER=1.2;
function botPull(p){
  if(!p.rope||p.rope.type!=='d')return 1;
  if(LV.jobs)return hzIdle>5?0.25:0.85;
  return Math.min(1,(LV.crew||CREW)*DGRAV*D.m/(11*p.m));
}
/* where the diamond should go next: into the port if it is in front of it, otherwise round the hull to the front first */
function haulGoal(){
  /* bots take the long way round a boom that would smash the load */
  var bm=LV.jobs&&LV.hp&&LV.round&&LV.haz&&LV.haz[0];
  /* round:2 is for the tester only: through the boom, just behind it */
  if(bm&&LV.round===2&&D.pos.z>bm.z-bm.len-1){var ba=hzArmA(bm,0)%6.2832;if(D.pos.z>bm.z+bm.len-0.5&&!(ba>1.9&&ba<2.6))return [-3.4,bm.z+bm.len+D.r+0.8];return [-3.4,bm.z-bm.len-4];}
  if(bm&&bm.k==='arm'&&D.pos.z>bm.z-bm.len+1){var bs=D.pos.x<0?-1:1,bw=bm.len+D.r+1.2;return Math.abs(D.pos.x)<bw-0.8&&D.pos.z>bm.z-bm.len?[bs*(bw+3),Math.min(D.pos.z,-RR-D.r)-1]:[bs*bw,bm.z-bm.len-2];}
  var q=shipLocal(D.pos.x,D.pos.z),out=SH.r+D.r+1.5,side=q[0]<0?-1:1;
  if(q[1]>SH.r*0.7+Math.abs(q[0])*0.3||Math.hypot(q[0],q[1])<dockR()+0.6)return [SH.x,SH.z];
  if(q[1]<-SH.r*0.3&&Math.abs(q[0])<out-0.8)return shipPt(side*out,q[1]);
  return shipPt(side*Math.max(0,Math.min(out,Math.abs(q[0]))-(q[1]>0?out*0.5:0)),out+1);
}
function botInput(p,dt){
  if(p.distract>0){p.distract-=dt;return p.dd;}
  if(LV.distract>0&&rnd()<dt*LV.distract*(1-0.16*upv(players[0],'crew'))){
    p.distract=0.7+rnd()*0.9;
    var a=rnd()*Math.PI*2;p.dd=V(Math.cos(a)*0.8,Math.sin(a)*0.8);
    release(p);return p.dd;
  }
  var gl=haulGoal(),sx=gl[0]-D.pos.x,sz=gl[1]-D.pos.z,sl=Math.hypot(sx,sz)||1,sdx=sx/sl,sdz=sz/sl;
  var rel=(p.pos.x-D.pos.x)*sdx+(p.pos.z-D.pos.z)*sdz;
  if(D.falling){release(p);return V(0,0);}
  if(D.lock)return botDrill(p);
  if(p.rope&&p.rope.type==='s')release(p);
  if(rel>D.r+0.3){
    if(!p.rope&&p.fireCd<=0&&Math.hypot(p.pos.x-D.pos.x,p.pos.z-D.pos.z)<RANGE-4){
      fireAt(p,D.pos.x+(rnd()-0.5)*D.r,D.pos.z+(rnd()-0.5)*D.r);
    }
    /* haul towards the port, leaning against any sideways drift so the diamond does not sail past */
    var w=Math.sin(t*2.1+p.slot*2)*0.25-Math.max(-STEER,Math.min(STEER,((D.vel.z-SH.vz)*sdx-(D.vel.x-SH.vx)*sdz)*0.6));
    return V(sdx-sdz*w,sdz+sdx*w);
  }
  if(p.rope)release(p);
  var tx,tz,off=D.r+3.3;
  if(rel<0){tx=D.pos.x-sdz*p.slot*(off+2);tz=D.pos.z+sdx*p.slot*(off+2);}
  else{tx=D.pos.x+sdx*off-sdz*p.slot*1.6;tz=D.pos.z+sdz*off+sdx*p.slot*1.6;}
  var dx=tx-p.pos.x,dz=tz-p.pos.z,m=Math.hypot(dx,dz)||1;
  return V(dx/m,dz/m);
}


