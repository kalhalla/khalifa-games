/* ---------- incoming rocks: they cross your layer, and break into smaller rocks when they hit each other ---------- */
/* lumps are a function of position, so vertices that share a corner move together: the rock stays solid, with no gaps between faces */
function lump(g,amp,seed){
  var pa=g.attributes.position;
  for(var i=0;i<pa.count;i++){
    var x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),l=Math.hypot(x,y,z)||1,nx=x/l,ny=y/l,nz=z/l;
    var f=1+amp*(Math.sin(nx*3.1+seed)*Math.sin(ny*2.7+seed*1.7)+0.7*Math.sin(nz*3.7-seed)+0.4*Math.sin((nx+ny)*5.3+seed*0.6));
    pa.setXYZ(i,x*f,y*f,z*f);
  }
  g.computeVertexNormals();
}
var inc=[],incT=1e9,incWarned=false,IMAX=14,gidN=0;
(function(){
  var mat=new THREE.MeshStandardMaterial({color:0x7a6b60,vertexColors:true,roughness:1});
  var geos=[];
  for(var n=0;n<4;n++){geos.push(wlChunk(n*5+41,3));}
  for(n=0;n<IMAX;n++){
    var m=new THREE.Mesh(geos[n%4],mat);m.receiveShadow=true;m.visible=false;W.add(m);
    var ring=new THREE.Mesh(new THREE.RingGeometry(0.93,1,48),new THREE.MeshBasicMaterial({color:0xff4a2a,transparent:true,opacity:0,toneMapped:false,fog:false,depthWrite:false,side:THREE.DoubleSide}));
    ring.material.depthTest=false;ring.renderOrder=6;ring.rotation.x=-Math.PI/2;ring.position.y=0.06;ring.visible=false;W.add(ring);
    /* a second ring closes on the first: when they meet, the rock is there */
    var cl=new THREE.Mesh(new THREE.RingGeometry(0.955,1,48),ring.material);cl.renderOrder=6;ring.add(cl);ring.userData.cl=cl;
    var ln=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0xff7a4a,transparent:true,opacity:0.6,toneMapped:false,fog:false}));
    ln.frustumCulled=false;ln.visible=false;W.add(ln);
    inc.push({m:m,ring:ring,ln:ln,on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:1,mass:10,sx:0,sy:0,sz:0,yf:1,inPlane:false,lastFx:-9,frag:false,age:0,imm:0,seen:0});
  }
})();
function killInc(e){e.on=false;e.m.visible=false;e.ring.visible=false;e.ln.visible=false;}
function freeInc(){for(var i=0;i<inc.length;i++)if(!inc[i].on)return inc[i];return null;}
function showInc(e){
  e.sx=(rnd()-0.5)*0.9;e.sy=(rnd()-0.5)*0.9;e.sz=(rnd()-0.5)*0.9;e.yf=0.8+rnd()*0.3;
  e.m.scale.set(e.r,e.r*e.yf,e.r);e.m.rotation.set(rnd()*6,rnd()*6,rnd()*6);
  e.on=true;e.m.visible=true;e.inPlane=Math.abs(e.y)<e.r*0.85+0.5;e.lastFx=-9;
}
function spawnInc(){
  var e=freeInc(),i,act=0;
  for(i=0;i<inc.length;i++)if(inc[i].on)act++;
  if(!e||act>(LV.jobs?9:6))return;
  var r=1.3+rnd()*0.9+TIER*0.18+(LV.rk||0),base=(rnd()<0.55||D.falling)?players[Math.floor(rnd()*players.length)].pos:D.pos;
  var ax=base.x+(rnd()-0.5)*12,az=base.z+(rnd()-0.5)*12;
  var d0=Math.hypot(ax,az),minR=RR+r+2.2;
  if(d0<minR){var q=minR/(d0||1);ax*=q;az*=q;if(d0<0.01){ax=minR;az=0;}}
  var ds=Math.hypot(ax-SH.x,az-SH.z),ms=SH.r+r+1.5;
  if(ds<ms){var q2=ms/(ds||1);ax=SH.x+(ax-SH.x)*q2;az=SH.z+(az-SH.z)*q2;}
  var tc=4.2+rnd()*1.8,y0=(26+rnd()*18)*(rnd()<0.65?1:-1),sph=9+rnd()*6,a=rnd()*Math.PI*2;
  e.vx=Math.cos(a)*sph;e.vz=Math.sin(a)*sph;e.vy=-y0/tc;
  e.x=ax-e.vx*tc;e.z=az-e.vz*tc;e.y=y0;
  e.r=r;e.mass=r*r*r*4;e.frag=false;e.age=0;e.imm=0;
  showInc(e);
  sfx('warn');
  if(!incWarned&&state==='play'){incWarned=true;toast('Incoming! Red ring = where it crosses');}
}
/* a rock breaks where it is: big ones into three, middling into two, small ones into dust */
function splitInc(e){
  var r=e.r,n=r>1.05?3:(r>0.62?2:0),k,f,a,el,sp,x=e.x,y=e.y,z=e.z,vx=e.vx,vy=e.vy,vz=e.vz;
  doFx(1,x,y,z);killInc(e);gidN++;
  for(k=0;k<n;k++){
    f=freeInc();if(!f)break;
    a=rnd()*6.283;el=(rnd()-0.5)*1.4;sp=4+rnd()*5;
    f.x=x+Math.cos(a)*r*0.45;f.z=z+Math.sin(a)*r*0.45;f.y=y+Math.sin(el)*r*0.45;
    f.vx=vx*0.45+Math.cos(a)*Math.cos(el)*sp;f.vz=vz*0.45+Math.sin(a)*Math.cos(el)*sp;f.vy=vy*0.45+Math.sin(el)*sp;
    f.r=r*(0.46+rnd()*0.12);f.mass=f.r*f.r*f.r*4;f.frag=true;f.age=0;f.imm=0.9;
    showInc(f);
  }
}
function moveInc(dt){
  for(var i=0;i<inc.length;i++){
    var e=inc[i];if(!e.on)continue;
    e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt;e.age+=dt;if(e.imm>0)e.imm-=dt;
    e.inPlane=Math.abs(e.y)<e.r*0.85+0.5;
    if((e.y*e.vy>0&&Math.abs(e.y)>60)||Math.hypot(e.x,e.z)>110||(e.frag&&e.age>16))killInc(e);
  }
}
function updateInc(dt){
  var i,j,e,f;
  if(LV.inc>0){
    incT-=dt;
    if(incT<=0){spawnInc();incT=LV.inc*(0.7+rnd()*0.6);}
  }
  if(LV.shower&&hzIdle<8){/* now and then they all come at once: more than one gun can stop */
    JB.shT-=dt;if(JB.shT<=0){JB.shT=LV.shower[1]*(0.85+rnd()*0.3);JB.shN=LV.shower[2];JB.shG=0.8;sayAll('ROCK SHOWER! Take cover',0.6);}
    if(JB.shN>0&&(JB.shG-=dt)<=0){JB.shG=0.35+rnd()*0.35;JB.shN--;spawnInc();}}
  moveInc(dt);
  for(i=0;i<inc.length;i++){
    e=inc[i];if(!e.on||e.imm>0)continue;
    for(j=i+1;j<inc.length;j++){
      f=inc[j];if(!f.on||f.imm>0)continue;
      var dx=e.x-f.x,dy=e.y-f.y,dz=e.z-f.z,lim=(e.r+f.r)*0.92;
      if(dx*dx+dy*dy+dz*dz<lim*lim){splitInc(e);splitInc(f);break;}
    }
    if(!e.on)continue;
    var q=Math.sqrt(e.x*e.x/(RR*RR)+e.y*e.y/(RR*RR*0.384)+e.z*e.z/(RR*RR));
    if(q<1+e.r*0.8/RR)splitInc(e);
  }
}
function ropeAnchor(p){
  var o=p.rope;
  if(o.type==='p'){var qp=players[o.pi]||p;return [qp.pos.x,qp.pos.z];}
  if(o.type==='d'){var c=Math.cos(D.ang),s=Math.sin(D.ang);return [D.pos.x+o.ox*c-o.oz*s,D.pos.z+o.ox*s+o.oz*c];}
  if(o.sh){var q=shipPt(o.lx,o.lz);o.ax=q[0];o.az=q[1];}
  return [o.ax,o.az];
}
/* cap: the most speed one rock may add. The diamond has one, so a hit is a setback to fight, not an instant loss. */
var KNOCK=4;
function hitBy(e,a,ra,mass,cap,soft){
  var dx=a.pos.x-e.x,dz=a.pos.z-e.z,d=Math.hypot(dx,dz)||1e-3,ov=e.r+ra-d;
  if(ov<=0)return false;
  var nx=dx/d,nz=dz/d;
  a.pos.x+=nx*ov;a.pos.z+=nz*ov;
  var rv=(e.vx-a.vel.x)*nx+(e.vz-a.vel.z)*nz;
  if(rv>0){var dv=rv*0.9*e.mass/(e.mass+mass);if(cap&&dv>cap)dv=cap;if(soft)dv*=soft;a.vel.x+=nx*dv;a.vel.z+=nz*dv;}
  return rv>2;
}
function incHits(){
  var i,j,e,p;
  for(i=0;i<inc.length;i++){
    e=inc[i];if(!e.on||!e.inPlane)continue;
    if(e.imm<=0){
      var shot=0;
      shipWalls(function(cx,cz,cr){
        var dx=e.x-cx,dz=e.z-cz,d=Math.hypot(dx,dz)||1e-3;
        if(d>=cr+e.r*0.9)return;
        var nx=dx/d,nz=dz/d,jj=shipBump(cx+nx*cr,cz+nz*cr,nx,nz,e.vx,e.vz,e.mass,0.5);
        if(jj>0){shot+=jj;e.vx+=jj*nx/e.mass;e.vz+=jj*nz/e.mass;}
      });
      if(shot>0){shipHitFx(shot,e.x,e.z);splitInc(e);continue;}
    }
    for(j=0;j<players.length;j++){
      p=players[j];if(p.respawn>0)continue;
      if(hitBy(e,p,p.r,p.m,0,1-0.13*upv(p,'suit'))&&t-e.lastFx>0.25){
        /* a proper rock does not nudge you, it launches you */
        if(LV.jobs&&e.r>0.85&&!(p.tum>0)){var kl=Math.hypot(p.vel.x,p.vel.z)||1,kr=Math.hypot(p.pos.x,p.pos.z)||1,kx=p.vel.x/kl+p.pos.x/kr*0.7,kz=p.vel.z/kl+p.pos.z/kr*0.7,kq=Math.hypot(kx,kz)||1;e.lastFx=t;doFx(2,p.pos.x,0.8,p.pos.z);knock(p,kx/kq,kz/kq,TIER?12:10.5);continue;}
        e.lastFx=t;shake=Math.max(shake,p===ME()?1:0.5);tellP(p,'Hit by a rock!',1,0.16);
        doFx(2,p.pos.x,0.8,p.pos.z);
      }
    }
    /* rocks shatter on the diamond: one shove, then fragments flying at the crew */
    if(!D.falling&&!D.cap&&!(e.frag&&e.imm>0)&&hitBy(e,D,D.r,D.m,KNOCK)){
      shake=Math.max(shake,0.7);slowT=0.12;doFx(3,D.pos.x,1,D.pos.z);splitInc(e);if(D.lock){D.vel=V(0,0);rockHelps();}continue;
    }
    for(j=0;j<players.length;j++){
      p=players[j];if(!p.rope||p.respawn>0||e.r<0.45+0.22*upv(p,'rope')*(upv(p,'rope')>0?1:0))continue;
      var an=ropeAnchor(p),sx=p.pos.x,sz=p.pos.z,vx=an[0]-sx,vz=an[1]-sz,L2=vx*vx+vz*vz||1e-3;
      var u=Math.max(0,Math.min(1,((e.x-sx)*vx+(e.z-sz)*vz)/L2)),qx=sx+vx*u,qz=sz+vz*u;
      if(Math.hypot(qx-e.x,qz-e.z)<e.r*0.9){
        release(p);doFx(4,qx,1,qz);shake=Math.max(shake,0.35);
        tellP(p,'Rope cut!',0,0);
      }
    }
  }
}

