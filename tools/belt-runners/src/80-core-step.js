/* ---------- physics step ---------- */
function step(dt){
  t+=dt;
  var i,p;
  for(i=0;i<players.length;i++){
    p=players[i];
    if(p.fireCd>0)p.fireCd-=dt;
    if(p.flash>0)p.flash-=dt;
    if(p.respawn>0){
      p.respawn-=dt;if(p.ghost)ghostStep(p,dt);
      if(p.respawn<=0){p.ghost=0;p.pos=V(p.sp.x,p.sp.z);p.vel=V(0,0);p.g.visible=true;}
      continue;
    }
    var ix=0,iz=0;
    if(p===ME()&&NET.role!=='client'){
      var ri=readInput();ix=ri.x;iz=ri.z;
    }else if(p.remote){
      if(performance.now()-p.netIn.at<600){ix=p.netIn.x;iz=p.netIn.z;}
    }else if(t>1.5){
      var b=hazAvoid(p,botAny(p,dt)),bk=botPull(p);ix=b.x*bk;iz=b.z*bk;
    }
    var m=Math.hypot(ix,iz);if(m>1){ix/=m;iz/=m;m=1;}
    var jk=LV.jobs?jobInput(p,dt):1;if(jk<1){ix*=jk;iz*=jk;m*=jk;}
    p.input.x=ix;p.input.z=iz;p.thrusting=m>0.1;
    if(m>0.1){p.face.x=ix;p.face.z=iz;}
    var jt=11*(1+0.05*upv(p,'jet'));p.vel.x+=ix*jt*dt;p.vel.z+=iz*jt*dt;
    gravity(p,dt,1);
    drillStep(p,i,dt);
  }
  if(!D.falling&&!D.cap&&!D.lock)gravity(D,dt,DGRAV/GRAV);

  updateInc(dt);hazStep(dt);
  /* tethers */
  var c=Math.cos(D.ang),s=Math.sin(D.ang);
  var onD=0;
  for(i=0;i<players.length;i++){
    p=players[i];
    if(!p.rope||p.respawn>0)continue;
    var o=p.rope,wx=0,wz=0,axp,azp;
    if(o.type==='p'){rescuePull(p,o,dt);continue;}
    if(o.type==='d'){
      if(D.falling){release(p);continue;}
      wx=o.ox*c-o.oz*s;wz=o.ox*s+o.oz*c;axp=D.pos.x+wx;azp=D.pos.z+wz;
      o.rest=Math.max(2.0,o.rest-1.2*dt);
    }else{
      if(o.sh){var qq=shipPt(o.lx,o.lz);o.ax=qq[0];o.az=qq[1];}
      axp=o.ax;azp=o.az;
      o.rest=Math.max(1.0,o.rest-5*dt);
    }
    var dx=axp-p.pos.x,dz=azp-p.pos.z,dist=Math.hypot(dx,dz)||1e-3;
    dx/=dist;dz/=dist;
    if(o.type==='s'&&dist<1.5){release(p);tellP(p,'Landed',0,0);continue;}
    if(dist>reachOf(p)+4){release(p);tellP(p,'Tether snapped',0,0);continue;}
    if(o.type==='d')onD++;
    if(dist>o.rest){
      var avx=o.type==='d'?D.vel.x:0,avz=o.type==='d'?D.vel.z:0;
      var closing=(avx-p.vel.x)*dx+(avz-p.vel.z)*dz;
      var f=70*(dist-o.rest)+5*closing;
      if(f<0)f=0;if(f>120)f=120;
      p.vel.x+=dx*f/p.m*dt;p.vel.z+=dz*f/p.m*dt;
      if(o.type==='d'){
        D.vel.x-=dx*f/D.m*dt;D.vel.z-=dz*f/D.m*dt;
        var tau=-f*(wx*dz-wz*dx);
        D.av+=tau/(D.m*2)*dt;
      }else if(o.sh){
        var Fx=-dx*f,Fz=-dz*f,rrx=axp-SH.x,rrz=azp-SH.z;
        SH.vx+=Fx/SH.m*dt;SH.vz+=Fz/SH.m*dt;SH.av+=(rrz*Fx-rrx*Fz)/SH.I*dt;
      }
    }
  }
  p=null;
  D.onD=onD;seamMove();
  /* someone idle while the others strain at a stone they cannot shift: tell them, once every ten seconds */
  for(i=0;i<players.length;i++){
    p=players[i];
    if(!(p===ME()||p.remote)||(playLv===0&&!DAILY.on&&!SAVE.tut))continue;
    if(LV.jobs)continue;
    if(D.lock){p.nag=p.drill>=0||p.respawn>0?Math.min(p.nag||0,2):(p.nag||0)+dt;if(p.nag>7){p.nag=-3;tellP(p,'Fly into a glowing seam and keep pushing',0,0);}continue;}
    if(onD>0&&!D.cap&&!D.falling&&p.respawn<=0&&!(p.rope&&p.rope.type==='d')&&Math.hypot(D.pos.x,D.pos.z)<RR+D.r+4)p.nag=(p.nag||0)+dt;else p.nag=Math.min(p.nag||0,3);
    if(p.nag>7){p.nag=-3;tellP(p,'They can\'t shift it without you. Tap the diamond',0,0);}
  }

  /* damping: a stabiliser brakes you when you stop thrusting */
  for(i=0;i<players.length;i++){
    p=players[i];if(p.respawn>0)continue;
    var near=Math.hypot(p.pos.x,p.pos.z)<RR+p.r+0.4;
    var damp=(p.thrusting?0.15:1.4)+(near?2.5:0);
    if(p.tum>0||p.weak>0)damp=p.tum>0?0.05:0.15;
    var pd=Math.exp(-damp*dt);
    p.vel.x*=pd;p.vel.z*=pd;
    var sp=Math.hypot(p.vel.x,p.vel.z);
    if(sp>16){p.vel.x*=16/sp;p.vel.z*=16/sp;}
    p.pos.x+=p.vel.x*dt;p.pos.z+=p.vel.z*dt;
  }
  if(D.lock){D.vel.x=D.vel.z=0;D.av=0;}
  else if(D.pop){var pl0=Math.hypot(D.pos.x,D.pos.z)||1;if(pl0>=RR+D.r+0.35){D.pop=false;D.vel.x*=0.42;D.vel.z*=0.42;}else{D.vel.x=D.pos.x/pl0*4.5;D.vel.z=D.pos.z/pl0*4.5;}}
  var dnear=!D.pop&&Math.hypot(D.pos.x,D.pos.z)<RR+D.r+0.3;
  var dd=Math.exp(-(0.12+(dnear&&!D.falling?1.2:0))*dt);
  D.vel.x*=dd;D.vel.z*=dd;D.av*=Math.exp(-1.0*dt);
  D.pos.x+=D.vel.x*dt;D.pos.z+=D.vel.z*dt;D.ang+=D.av*dt;

  stepShip(dt);
  /* collisions */
  for(i=0;i<players.length;i++){
    p=players[i];if(p.respawn>0)continue;
    collideStatic(p,0,0,RR,0.15);
    shipCollideBody(p,p.m*4,0.3);
    if(D.lock)collideStatic(p,D.pos.x,D.pos.z,D.r,0.2);
    else if(!D.falling&&!D.cap)collide(p,D,0.35);
    for(var j=i+1;j<players.length;j++){
      if(players[j].respawn>0)continue;
      collide(p,players[j],0.5);
    }
  }
  if(!D.falling&&!D.cap&&!D.lock){if(!D.pop)collideStatic(D,0,0,RR,0.15);shipCollideBody(D,D.m,0.2);}
  incHits();if(state!=='play')return;
  jobStep(dt);if(state!=='play')return;

  /* lost to space */
  for(i=0;i<players.length;i++){
    p=players[i];if(p.respawn>0)continue;
    var pr=Math.hypot(p.pos.x,p.pos.z);
    if(p===ME()&&pr>26&&pr<=LOST&&!p.rope&&toastT<=0)toast('Drifting away! Harpoon the rock');
    if(pr>LOST){
      release(p);if(LV.jobs)ghostStart(p,p===ME()||p.remote);else p.respawn=2.0;p.tum=p.weak=0;p.g.visible=false;if(LV.jobs)crewMates(p).forEach(function(q){say(q,'They\'re gone! Hold on till they\'re back',0.3);});
      if(!p.ghost)tellP(p,'Lost in space! Respawning',0,0);
    }
  }
  if(!D.falling&&Math.hypot(D.pos.x,D.pos.z)>LOST){
    if(LV.limit===0){
      D.pos=V(0,-(RR+D.r+0.05));D.vel=V(0,0);D.av=0;
      for(i=0;i<players.length;i++)release(players[i]);
      toast('Diamond reset');
    }else{
      D.falling=true;D.fall=0;
      for(i=0;i<players.length;i++)release(players[i]);
      toast('The diamond is drifting away!');
    }
  }
  if(D.falling){
    D.fall+=dt;
    if(D.fall>1.6){finish(false,'The diamond drifted off into deep space at '+Math.floor(t)+'s. Keep hold of it and brake before it clears the rock.');return;}
  }
  /* dock */
  /* a stone lost behind the rock on an untimed level could stay lost: after a minute the ship starts winching it in */
  if(D.lock)D.freeT=0;else D.freeT=(D.freeT||0)+dt;
  if(LV.limit===0&&D.freeT>60&&!D.cap&&!D.falling){var wg=haulGoal(),wx0=wg[0]-D.pos.x,wz0=wg[1]-D.pos.z,wl0=Math.hypot(wx0,wz0)||1,ra=Math.hypot(D.pos.x,D.pos.z)||1,
    side=(D.pos.z>0||Math.abs(D.pos.x)<RR+D.r)&&D.pos.z>-RR?1:0,sx0=(D.pos.x<0?-1:1);
    if(side){wx0=sx0*(RR+D.r+3)-D.pos.x;wz0=(Math.abs(D.pos.x)>RR+D.r+1?-RR-4:D.pos.z)-D.pos.z;wl0=Math.hypot(wx0,wz0)||1;}
    D.vel.x+=(wx0/wl0*3-D.vel.x)*dt*0.9;D.vel.z+=(wz0/wl0*3-D.vel.z)*dt*0.9;
    if(!D.winch){D.winch=true;toast('The ship is winching it in. Lend a hand!',3);}}
  /* the clamps: once the diamond is properly in the port they take it from the crew and draw it home. Without them it could
     sit wedged against astronauts inside the port for ever. The radius is only reachable through the opening, not through the hull. */
  var gx=SH.x-D.pos.x,gz=SH.z-D.pos.z,gd=Math.hypot(gx,gz);
  if(!D.falling&&!D.cap&&gd<dockR()){D.cap=true;for(i=0;i<players.length;i++)release(players[i]);}
  if(D.cap){
    if(gd<0.25){D.pos.x=SH.x;D.pos.z=SH.z;D.vel=V(0,0);finish(true);return;}
    var gv=Math.min(7,gd/dt);D.vel.x=SH.vx+gx/gd*gv;D.vel.z=SH.vz+gz/gd*gv;
    return;
  }
  if(LV.limit>0&&t>=LV.limit)finish(false,'Time ran out with the diamond still out there.');
}

