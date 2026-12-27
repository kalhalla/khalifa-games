/* ---------- render sync ---------- */
var camOff=1.15,DCAM=1.15,camYawA=0,camEl=0.6,camR=26,camUp=new THREE.Vector3();
var eul=new THREE.Euler(),qo=new THREE.Quaternion(),camT=V(0,-8),clock=null,acc=0,FIXED=1/60,camYaw=0,camRoll=0,camH=16,camClock=0,camYawM=0,camPitchM=0,camZoom=1,camManual=0,tgtW=new THREE.Vector3(),fovK=0,lastSpark=0;
var homeK=0;
var ropeV=new THREE.Vector3(),dTx=0,dTz=0,shTx=0,shTz=0;
function sync(dt){
  var i,p;
  /* the diamond rolls with the pull and the ship heels when it is knocked */
  var fs=D.falling?Math.max(0.05,1-D.fall/1.7):1,s0=D.r/1.7,kt=Math.min(1,2.5*dt),cl=function(v,m){return v<-m?-m:(v>m?m:v);};
  dTx+=(cl(D.vel.z*0.07,0.5)-dTx)*kt;dTz+=(cl(-D.vel.x*0.07,0.5)-dTz)*kt;
  D.mesh.scale.setScalar(s0*fs);
  D.mesh.position.set(D.pos.x,D.lock?0.95:1.1+0.22*Math.sin(camClock*0.7),D.pos.z);
  var cda=Math.cos(D.ang),sda=Math.sin(D.ang);
  D.mesh.rotation.set(dTx*cda-dTz*-sda+0.1*Math.sin(camClock*0.5),-D.ang,dTz*cda-dTx*sda+0.1*Math.sin(camClock*0.63+1));D.mesh.updateMatrix();
  shTx+=(cl(SH.vz*0.07,0.3)-shTx)*kt;shTz+=(cl(-SH.vx*0.07,0.3)-shTz)*kt;
  shipG.position.set(SH.x,0.15*Math.sin(camClock*0.45),SH.z);shipG.rotation.order='YXZ';shipG.rotation.set(shTx+0.03*Math.sin(camClock*0.4),SH.ang,shTz+0.04*Math.sin(camClock*0.33+2));
  for(i=0;i<players.length;i++){
    p=players[i];
    var dq=D.lock&&p.drill>=0?SEAM[p.drill]:null;
    if(dq&&state==='play'){
      /* sparks fly back off the rock, with grit and dust among them */
      if(p===ME())shake=Math.max(shake,0.07);
      for(var sk0=0;sk0<(Math.random()<dt*75?1:0);sk0++)emit(dq.x*1.02,0.95+(Math.random()-0.5)*0.3,dq.z*1.02,dq.x/RR*(3+Math.random()*8)+(Math.random()-0.5)*9,(Math.random()-0.3)*8,dq.z/RR*(3+Math.random()*8)+(Math.random()-0.5)*9,0.25+Math.random()*0.35,1,0.62,0.2,0.04+Math.random()*0.05);
      if(Math.random()<dt*22){var rk=wlRockTone;emit(dq.x*1.02,0.9,dq.z*1.02,dq.x/RR*(1.5+Math.random()*2.5)+(Math.random()-0.5)*2.5,(Math.random()-0.35)*2.5,dq.z/RR*(1.5+Math.random()*2.5)+(Math.random()-0.5)*2.5,0.9+Math.random()*0.6,rk[0],rk[1],rk[2],0.28+Math.random()*0.22,1);}
    }
    /* everyone rides at their own drifting height (looks only: the physics stays in its layer) */
    var py=p.hy=(0.55*Math.sin(camClock*0.8+i*2.1)+0.25*Math.sin(camClock*1.7+i))*(dq?0.25:1);
    p.hyS=p.hyS===undefined?py:p.hyS+(py-p.hyS)*Math.min(1,4*dt);py=p.hy=p.hyS;
    crewPose(p,i,dt);
    var arr=p.line.userData.pts,show=false,ex=0,ey=0.95,ez=0,gr=1,slack=0,sx0=p.waist.x,sy0=p.waist.y,sz0=p.waist.z,whip=0,o=p.rope;
    if(o&&p.respawn<=0){
      var an=ropeAnchor(p);ex=an[0];ez=an[1];ey=o.type==='d'?1:0.9;
      if(o.type==='d'){/* bury the harpoon just inside the gem's widest edge, following its tilt */
        var l1=Math.hypot(o.ox,o.oz)||1e-3,kk=D.r*0.86/l1;
        ropeV.set(o.ox*kk/D.mesh.scale.x,0.1,o.oz*kk/D.mesh.scale.z).applyMatrix4(D.mesh.matrix);ex=ropeV.x;ey=ropeV.y;ez=ropeV.z;
      }
      slack=Math.max(0,o.rest-Math.hypot(ex-sx0,ez-sz0));
      gr=Math.min(1,(t-o.t0)/o.dur);whip=(1-gr)*0.5+Math.max(0,o.t0+0.8-t)*0.35;show=true;
      if(gr>=1&&!o.puffed){o.puffed=true;sfx('attach',ex,ez);burst(ex,ey,ez,12,4.5,0.45,o.type==='d'?0.5:1,o.type==='d'?0.95:0.7,o.type==='d'?1:0.35);if(p===ME())shake=Math.max(shake,0.12);}
    }else if(p.flash>0){
      ex=p.fx;ez=p.fz;var fs2=(0.15-p.flash)/0.15;gr=fs2<0.5?fs2*2:2-2*fs2;whip=0.2;show=true;
    }
    if(show){
      var dxr=ex-sx0,dzr=ez-sz0,dyr=ey-sy0,len2=Math.hypot(dxr,dzr)||1,px2=-dzr/len2,pz2=dxr/len2;
      var sag=Math.min(3,slack*0.6)+0.1,k2,u,uu,wv,x2,y2,z2;
      for(k2=0;k2<16;k2++){
        u=k2/15;uu=u*gr;
        wv=Math.sin(u*10-camClock*28)*whip*Math.sin(Math.PI*u);
        x2=sx0+dxr*uu+px2*wv;z2=sz0+dzr*uu+pz2*wv;y2=sy0+dyr*uu-sag*4*uu*(1-uu);
        if(k2<15||gr<1){/* wrap the rope round the rock instead of through it */
          var rd=Math.sqrt((x2*x2+z2*z2)/(RR*RR)+(y2*y2)/(RR*RR*0.384));
          if(rd<1.05){var qs=1.05/(rd||1e-3);x2*=qs;z2*=qs;y2*=qs;}
        }
        arr[k2*3]=x2;arr[k2*3+1]=y2;arr[k2*3+2]=z2;
      }
      skinRope(p.line,0.055);
      p.tip.position.set(arr[45],arr[46],arr[47]);
      var tdx=arr[45]-arr[42],tdy=arr[46]-arr[43],tdz=arr[47]-arr[44],tl=Math.hypot(tdx,tdy,tdz)||1;
      p.tip.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(tdx/tl,tdy/tl,tdz/tl));
    }
    p.tip.visible=show;
    p.line.visible=show;
    var jon=p.thrusting&&p.respawn<=0&&(state==='play'||state==='menu'),mag=jon?Math.min(1,Math.hypot(p.input.x,p.input.z)):0;p.jet=(p.jet||0)+(mag-(p.jet||0))*Math.min(1,(mag>0?16:9)*dt);
    for(k2=0;k2<2;k2++)setJet(i*2+k2,p.noz[k2],p.nozD,0.105,p.respawn>0||p.jet<0.03?0:(0.3+1.05*p.jet)*(0.92+0.1*Math.sin(camClock*57+i*2+k2)),1.0*p.jet,0.42*p.jet,0.12*p.jet);
    if(jon&&Math.random()<dt*26){k2=Math.random()<0.5?0:1;emit(p.noz[k2].x+p.nozD.x*0.9,p.noz[k2].y+p.nozD.y*0.9,p.noz[k2].z+p.nozD.z*0.9,p.vel.x*0.4+p.nozD.x*5+(Math.random()-0.5),p.nozD.y*5+(Math.random()-0.5),p.vel.z*0.4+p.nozD.z*5+(Math.random()-0.5),0.55,0.42,0.40,0.46,0.3,1);}
  }
  if(!D.lock)rock.rotation.y+=dt*0.06;
  updateDebris(dt,state==='play');
  var h=ME().pos;
  camClock+=dt;
  /* the asteroid tumbles against the sky. The camera rides with it, so the stars and planet wheel past while the play layer stays readable */
  var tb=CALM?0:1;
  W.rotation.x=tb*0.20*Math.sin(camClock*0.11);W.rotation.z=tb*0.24*Math.sin(camClock*0.083+1.3);W.rotation.y=tb*0.18*Math.sin(camClock*0.05+0.6);
  if(!D.lock){rock.rotation.x+=dt*0.035;rock.rotation.z+=dt*0.022;}
  W.updateMatrixWorld(true);
  var hv=ME().vel;
  /* chase camera: low, behind the haul, looking along the line to the ship. Steer it by hand and it eases back after a few idle seconds */
  camManual=Math.max(0,camManual-dt);
  if(K.KeyQ||K.KeyE){camYawM+=((K.KeyE?1:0)-(K.KeyQ?1:0))*1.4*dt;camManual=5;}
  if(camManual<=0&&swoopT<=0){camYawM*=Math.exp(-1.1*dt);camPitchM*=Math.exp(-1.1*dt);}
  var ax=D.pos.x*0.6+h.x*0.4-SH.x,az=D.pos.z*0.6+h.z*0.4-SH.z,al=Math.hypot(ax,az);
  /* while there is drilling to do, stand outside the rock on the side you are on, looking in: the seam is always in front of you */
  var dc=D.lock&&state==='play'&&swoopT<=0,fc0=h;
  if(dc&&LV.jobs&&ME().job==='g'&&ME().respawn<=0){var dg=digger();if(dg.respawn<=0)fc0=V(h.x*0.35+dg.pos.x*0.65,h.z*0.35+dg.pos.z*0.65);}
  if(dc){if(Math.hypot(fc0.x,fc0.z)>2){var yd=Math.atan2(fc0.x,fc0.z)-camYawA-camOff;yd-=Math.round(yd/(Math.PI*2))*Math.PI*2;camYawA+=yd*Math.min(1,2.4*dt);}}
  else if(al>7&&swoopT<=0){var ya=Math.atan2(ax,az),dy=ya-camYawA;dy-=Math.round(dy/(Math.PI*2))*Math.PI*2;camYawA+=dy*Math.min(1,0.9*dt)*Math.min(1,(al-7)/6);}
  if(swoopT>0){swoopT-=dt;camYawM+=0.9*dt;}
  var yawPrev=camYaw;camOff+=((D.lock&&state!=='won'&&!dc?DCAM:0)-camOff)*Math.min(1,1.1*dt);if(ME().tum>0&&!CALM){camYawM+=1.5*dt;camManual=0.5;shake=Math.max(shake,0.12);}camYaw+=(camYawA+camOff+camYawM+tb*0.10*Math.sin(camClock*0.19)-camYaw)*Math.min(1,2.6*dt);
  var rollT=Math.max(-0.16,Math.min(0.16,(camYaw-yawPrev)/Math.max(dt,0.004)*-0.12))+tb*0.03*Math.sin(camClock*0.31);
  camRoll+=(rollT-camRoll)*Math.min(1,2*dt);
  var tx=h.x*0.42+D.pos.x*0.36+SH.x*0.22,tz=h.z*0.42+D.pos.z*0.36+SH.z*0.22;
  if(dc){var fr=Math.hypot(fc0.x,fc0.z)||1,fq=Math.min(1,(RR+0.6)/fr);tx=fc0.x*(0.45+0.55*fq);tz=fc0.z*(0.45+0.55*fq);}
  else if(D.lock){tx=h.x*0.45+D.pos.x*0.55;tz=h.z*0.35+(D.pos.z-1.5)*0.65;}
  if(swoopT>0){tx=SH.x;tz=SH.z;}
  var k=Math.min(1,3*dt);camT.x+=(tx-camT.x)*k;camT.z+=(tz-camT.z)*k;
  var cyw=Math.cos(camYaw),syw=Math.sin(camYaw),tV=Math.tan(camBaseFov*Math.PI/360),tH=tV*cam.aspect,fitP=swoopT>0?[[SH.x,SH.z,SH.r+1]]:dc?[[h.x,h.z,1.3]]:[[h.x,h.z,1.3],[D.pos.x,D.pos.z,D.r+0.4]];
  if(dc){if(Math.hypot(D.pos.x-fc0.x,D.pos.z-fc0.z)<8)fitP.push([D.pos.x,D.pos.z,D.r*0.8]);}
  if(LV.jobs&&state==='play'&&swoopT<=0){crewMates(ME()).forEach(function(q){if(q.respawn<=0&&Math.hypot(q.pos.x-h.x,q.pos.z-h.z)<(dc&&!inTrouble(q)?8:24))fitP.push([q.pos.x,q.pos.z,1.2]);});for(i=0;i<EN.length;i++){var e9=EN[i];if(e9.on&&e9.k<2&&Math.hypot(e9.x-h.x,e9.z-h.z)<15)fitP.push([e9.x,e9.z,1]);}}
  if(swoopT<=0){if(D.lock){/* only the two nearest seams: showing all four makes everyone tiny */var sn=SEAM.filter(function(q){return q.pr<1;}).sort(function(a,b){return Math.hypot(a.x-h.x,a.z-h.z)-Math.hypot(b.x-h.x,b.z-h.z);});for(i=0;i<Math.min(state==='menu'?0:(dc?1:2),sn.length);i++)fitP.push([sn[i].x,sn[i].z,0.9]);}else fitP.push([SH.x,SH.z,SH.r*(state==='menu'?1.25:0.75)]);}
  /* danger counts as part of the shot: the camera pulls back to take in any rock about to cross near you */
  if(state==='play'&&swoopT<=0)for(i=0;i<inc.length;i++){var ie0=inc[i];if(!ie0.on||!ie0.vy)continue;var tq=-ie0.y/ie0.vy;if(tq<-0.1||tq>3.4)continue;
    var rx0=ie0.x+ie0.vx*Math.max(0,tq),rz0=ie0.z+ie0.vz*Math.max(0,tq);if(Math.hypot(rx0-h.x,rz0-h.z)<9||Math.hypot(rx0-D.pos.x,rz0-D.pos.z)<D.r+4)fitP.push([rx0,rz0,ie0.r*0.6]);}
  /* how far back to sit so the crew, the diamond and the ship are all in frame, at a given height */
  function fit(el){
    var ce=Math.cos(el),se=Math.sin(el),R=dc?10:13;
    for(var q=0;q<fitP.length;q++){
      var fx=fitP[q][0]-camT.x,fz=fitP[q][1]-camT.z,rt=fx*cyw-fz*syw,bk=fx*syw+fz*cyw;
      R=Math.max(R,bk*ce+(Math.abs(rt)+fitP[q][2])/(tH*0.94),bk*ce+(Math.abs(bk*se)+fitP[q][2])/(tV*0.80));
    }
    return Math.min(46,R);
  }
  function shipBlocks(x,y,z,qx,qz){if(y>1.9+(2.6+D.r*0.5)/2||Math.hypot(x-qx,z-qz)<0.9)return false;var sd=Math.hypot(x-SH.x,z-SH.z);if(sd>SH.r+0.3||sd<SH.ri-0.1)return false;var sl=shipLocal(x,z);return sl[1]<Math.abs(sl[0])*0.55;}
  /* is the asteroid, the gem or the hull in the way? */
  function hidden(el,R,qx,qz,gem){
    var cx=camT.x+syw*Math.cos(el)*R,cy=0.8+Math.sin(el)*R,cz=camT.z+cyw*Math.cos(el)*R;
    for(var q=1;q<14;q++){var u=q/14,x=cx+(qx-cx)*u,y=cy+(1.2-cy)*u,z=cz+(qz-cz)*u;if((x*x+z*z)/(RR*RR)+y*y/(RR*RR*0.384)<1.0)return true;if(gem&&Math.hypot(x-D.pos.x,y-1.1,z-D.pos.z)<D.r*1.02&&Math.hypot(x-qx,z-qz)>0.8)return true;if(gem&&shipBlocks(x,y,z,qx,qz))return true;}
    return false;
  }
  var el0=dc?0.74:0.56,R0=fit(el0);
  if(swoopT<=0)while(el0<1.3&&(hidden(el0,R0,h.x,h.z,!D.falling)||(!dc&&hidden(el0,R0,D.pos.x,D.pos.z)))){el0+=0.09;R0=fit(el0);}
  camEl+=(el0-camEl)*Math.min(1,(el0>camEl?4:0.9)*dt);
  camZoom+=((swoopT>0?0.95:camZoomU)-camZoom)*Math.min(1,3*dt);
  var R1=fit(camEl);camR+=(R1-camR)*Math.min(1,(R1>camR?4.5:1.0)*dt);
  var R=camR*camZoom,elev=Math.max(0.12,Math.min(1.42,camEl+camPitchM+tb*0.05*Math.sin(camClock*0.14)));
  tgtW.set(camT.x,0.8,camT.z);W.localToWorld(tgtW);
  cam.position.set(camT.x+syw*Math.cos(elev)*R,0.8+Math.sin(elev)*R,camT.z+cyw*Math.cos(elev)*R);W.localToWorld(cam.position);
  var hsp=Math.hypot(hv.x,hv.z);
  for(i=0;i<inc.length;i++){var ie=inc[i];if(ie.on&&ie.inPlane){var dh=Math.hypot(ie.x-ME().pos.x,ie.z-ME().pos.z)-ie.r;if(dh<7)shake=Math.max(shake,0.22*(1-dh/7));}}
  shake*=Math.exp(-4.5*dt);
  /* a shudder, not static: smooth at any frame rate, and almost nothing if the player asks for less motion */
  var shk=Math.min(1.1,shake)*(CALM?0.15:1);cam.position.x+=shk*0.42*(Math.sin(camClock*67)+0.6*Math.sin(camClock*103+1));cam.position.y+=shk*0.42*(Math.sin(camClock*73+2)+0.6*Math.sin(camClock*97+4));cam.position.z+=shk*0.30*Math.sin(camClock*61+5);
  var rl=camRoll+shk*0.03*Math.sin(camClock*59+3);cam.up.copy(camUp.set(Math.sin(rl)*cyw,Math.cos(rl),-Math.sin(rl)*syw).transformDirection(W.matrixWorld));
  cam.lookAt(tgtW);
  fovK+=((Math.min(1,hsp/9)*9*(state==='play'?1:0)+shake*5+(swoopT>0?10:0))-fovK)*Math.min(1,6*dt);
  var home=state==='menu'?1:0;homeK+=(home-homeK)*Math.min(1,4*dt);if(homeK>0.01){var vw=window.innerWidth,vh=window.innerHeight,ls=vw>vh;cam.setViewOffset(vw,vh,ls?-vw*0.17*homeK:0,ls?0:vh*0.20*homeK,vw,vh);}else if(cam.view&&cam.view.enabled)cam.clearViewOffset();
  cam.fov=camBaseFov+fovK;cam.updateProjectionMatrix();
  meMark.visible=state==='play'&&(ME().respawn<=0||!!ME().ghost);meMark.position.set(h.x,(ME().hy||0)+2.75+0.12*Math.sin(camClock*4),h.z);W.localToWorld(meMark.position);meMark.quaternion.copy(cam.quaternion);meMark.scale.setScalar(Math.max(0.35,cam.position.distanceTo(meMark.position)/26));meMark.material.color.setHex(ME().color);
  /* key light always comes across the picture from one side, so every shape has a lit face and a dark one */
  var sa=camYaw*0.5+0.35*Math.sin(camClock*0.07)-0.25;
  sun.position.set(tgtW.x+Math.cos(sa)*26,tgtW.y+17,tgtW.z+Math.sin(sa)*-26+8);sun.target.position.copy(tgtW);
  rim.position.set(tgtW.x-Math.cos(sa)*22,tgtW.y+5,tgtW.z-18);rim.target.position.copy(tgtW);skySun.value.copy(sun.position).sub(tgtW).normalize();
  if(dockMat){var dd2=Math.hypot(D.pos.x-SH.x,D.pos.z-SH.z);dockMat.opacity=0.18+0.3*Math.max(0,1-dd2/12)+0.06*Math.sin(camClock*4);for(var pl2=0;pl2<portLights.length;pl2++)portLights[pl2].scale.setScalar(1+0.25*Math.sin(camClock*5+pl2*3));}
  shipArrow();syncDrill(dt);hazSync(dt);jobSync(dt);updDust(dt,hsp);
  if(camClock-lastSpark>0.16){lastSpark=camClock;var sa2=rnd()*Math.PI*2;emit(D.pos.x+Math.cos(sa2)*D.r*0.8,1+(rnd()-0.5)*D.r*1.4,D.pos.z+Math.sin(sa2)*D.r*0.8,(rnd()-0.5)*0.6,0.8,(rnd()-0.5)*0.6,0.7,dLight.color.r,dLight.color.g,dLight.color.b);}
  updParticles(dt);
  for(i=0;i<inc.length;i++){
    var ee=inc[i];if(!ee.on)continue;
    ee.m.position.set(ee.x,ee.y,ee.z);ee.m.rotation.x+=ee.sx*dt;ee.m.rotation.y+=ee.sy*dt;ee.m.rotation.z+=ee.sz*dt;
    var tcr=ee.vy?-ee.y/ee.vy:99,appr=tcr>-ee.r*0.85/Math.abs(ee.vy||1);
    if(ee.inPlane||(tcr>0&&tcr<7)){
      var cxp=ee.x+ee.vx*Math.max(0,tcr),czp=ee.z+ee.vz*Math.max(0,tcr),warn=Math.max(0,Math.min(1,1-tcr/4.5));
      ee.ring.visible=true;ee.ring.position.set(cxp,0.06,czp);ee.ring.scale.set(ee.r*1.05,ee.r*1.05,1);ee.ring.userData.cl.visible=!ee.inPlane;ee.ring.userData.cl.scale.setScalar(1+Math.max(0,tcr)*0.42);
      ee.ring.material.opacity=ee.inPlane?0.9:(0.15+0.6*warn)*(0.65+0.35*Math.sin(camClock*(10+16*warn)));
      var la=ee.ln.geometry.attributes.position.array;la[0]=ee.x;la[1]=ee.y;la[2]=ee.z;la[3]=cxp;la[4]=0.06;la[5]=czp;ee.ln.geometry.attributes.position.needsUpdate=true;
      ee.ln.visible=!ee.inPlane&&tcr>0;
    }else{ee.ring.visible=false;ee.ln.visible=false;}
  }
  belt.rotation.y+=dt*0.004;sky.position.copy(cam.position);
  $('hTime').textContent=(DAILY.on?'Daily':'Lv '+(playLv+1))+(LV.limit>0&&state==='play'?' · '+Math.max(0,Math.ceil(LV.limit-t))+'s':'');
  $('hDist').textContent='To ship: '+Math.max(0,Math.hypot(D.pos.x-SH.x,D.pos.z-SH.z)-dockR()).toFixed(0)+'m';
  $('hRopes').textContent=D.lock?'Drilled '+Math.floor(drillPct()*100)+'%':'On diamond '+(D.onD||0)+'/3';
  if(toastT>0){placeToast();toastT-=dt;if(toastT<=0)$('toast').classList.remove('on');}
}

/* when the ship is out of the picture, a small arrow at the edge says which way home is */
var saV=new THREE.Vector3(),saOn=false;
function shipArrow(){
  var e=$('shipArrow'),on=false,x=0,y=0,a=0;
  var sq=-1;if(LV.jobs&&D.lock){sq=LV.seq?seqNext():seamNear(ME().pos.x,ME().pos.z,99);}e.classList.toggle('seam',sq>=0);
  if(state==='play'&&!PAUSED){if(sq>=0)saV.set(SEAM[sq].x,1,SEAM[sq].z);else saV.set(SH.x,2,SH.z);W.localToWorld(saV);saV.project(cam);var b=saV.z>1;x=b?-saV.x:saV.x;y=b?-saV.y:saV.y;
    if(b||Math.abs(x)>1.02||Math.abs(y)>1.02){on=true;var w=window.innerWidth,h=window.innerHeight,mx=1-64/w,my=1-(h>w?230:90)/h,k=Math.min(mx/Math.max(1e-3,Math.abs(x)),my/Math.max(1e-3,Math.abs(y)));x*=k;y*=k;a=Math.atan2(-y*h,x*w);}}
  if(on!==saOn){saOn=on;e.classList.toggle('on',on);}
  if(on){e.style.transform='translate('+((x+1)/2*window.innerWidth).toFixed(1)+'px,'+((1-y)/2*window.innerHeight).toFixed(1)+'px)';e.firstElementChild.style.transform='rotate('+a.toFixed(3)+'rad)';}
}
/* if a phone cannot keep up, trade sharpness first and shadows last. Judged on two-second averages while playing. */
var GOV={t:0,n:0,last:0,lvl:0};
function govern(now){
  var d=now-GOV.last;GOV.last=now;
  if(state!=='play'||d>250||d<=0){GOV.t=GOV.n=0;return;}
  GOV.t+=d;GOV.n++;if(GOV.t<2000)return;
  var ms=GOV.ms=GOV.t/GOV.n;GOV.t=GOV.n=0;
  if(ms<22||GOV.lvl>=3)return;
  GOV.lvl++;var pr=Math.min(window.devicePixelRatio||1,DPRCAP);
  if(GOV.lvl<3){renderer.setPixelRatio(Math.min(pr,GOV.lvl===1?1.5:1.1));resize();}
  else{if(POST)POST.on=false;renderer.shadowMap.autoUpdate=false;sun.castShadow=false;}
}
function frame(now){
  requestAnimationFrame(frame);govern(now);
  if(clock===null)clock=now;
  var dt=Math.min(0.05,(now-clock)/1000);clock=now;
  if(PAUSED)dt=0;
  if(slowT>0){slowT-=dt;dt*=0.3;}
  if(state==='play'&&!PAUSED){
    if(NET.role==='client'){t+=dt;netSmooth(dt);clientTick(now);}
    else{acc+=dt;while(acc>=FIXED&&state==='play'){step(FIXED);acc-=FIXED;}}
    if(NET.role==='host')hostTick(now);
  }
  sync(dt);sndFrame(dt);coachTick(dt);
  draw();clipFrame(now);
}
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname))window.__dbg=function(c){return eval(c);};
/* start: a new player lands straight in level 1; everyone else gets the home screen */
setupLevel();camT.x=0;camT.z=-6;
function boot(){
  if(joinCode){showLobby('lbJoin');if(CG.on&&CG.room)$('lbJoinGo').click();return;}
  if(CG.on&&CG.inst){hostRoom(3);return;}
  if(!JOBTEST&&!SAVE.tut&&SAVE.unlocked===0&&!/[?&]menu\b/.test(location.search)){NET.role='solo';startRun();return;}
  lv=Math.min(SAVE.unlocked,LEVELS.length-1);setupLevel();goHome();
}
cgInit(function(){
  if(CG.room){var rj=CG.room.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);if(rj.length>=4)joinCode=rj;}
  lobbyInit();
  try{var S=cgS();if(S)S.game.loadingStop();}catch(_){}
  boot();
});
requestAnimationFrame(frame);
})();
</script>
</body>
</html>
