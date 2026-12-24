function dockR(){return D.r+1.2;}
function shipWalls(f){var c=Math.cos(SH.ang),s=Math.sin(SH.ang);for(var i=0;i<SH.walls.length;i++){var w=SH.walls[i];f(SH.x+w[0]*c+w[1]*s,SH.z-w[0]*s+w[1]*c,w[2]);}}
function shipPt(lx,lz){var c=Math.cos(SH.ang),s=Math.sin(SH.ang);return [SH.x+lx*c+lz*s,SH.z-lx*s+lz*c];}
function shipLocal(wx,wz){var c=Math.cos(SH.ang),s=Math.sin(SH.ang),rx=wx-SH.x,rz=wz-SH.z;return [rx*c-rz*s,rx*s+rz*c];}
/* a body (mass mb, velocity vb) meets the ship at P with normal n pointing from the ship to the body. The ship takes the impulse, spin included. Returns the impulse. */
function shipBump(px,pz,nx,nz,vbx,vbz,mb,e){
  var rx=px-SH.x,rz=pz-SH.z,vsx=SH.vx+SH.av*rz,vsz=SH.vz-SH.av*rx,vn=(vbx-vsx)*nx+(vbz-vsz)*nz;
  if(vn>=0)return 0;
  var k=rz*nx-rx*nz,j=-(1+e)*vn/(1/mb+1/SH.m+k*k/SH.I);
  SH.vx-=j*nx/SH.m;SH.vz-=j*nz/SH.m;SH.av-=j*k/SH.I;
  return j;
}
function shipHitFx(j,x,z){
  if(j>60&&t-shipFx>0.25){shipFx=t;shake=Math.max(shake,Math.min(0.9,j/500));doFx(5,x,1.5,z);}
}
function shipCollideBody(b,mass,rest){
  shipWalls(function(cx,cz,cr){
    var dx=b.pos.x-cx,dz=b.pos.z-cz,d=Math.hypot(dx,dz)||1e-3,min=cr+b.r;
    if(d>=min)return;
    var nx=dx/d,nz=dz/d;
    b.pos.x=cx+nx*min;b.pos.z=cz+nz*min;
    var j=shipBump(cx+nx*cr,cz+nz*cr,nx,nz,b.vel.x,b.vel.z,mass,rest);
    if(j>0){b.vel.x+=j*nx/mass;b.vel.z+=j*nz/mass;shipHitFx(j,cx+nx*cr,cz+nz*cr);}
  });
}
/* the ship is a heavy body: knocked about, bouncing off the rock, then drifting back to its station */
function stepShip(dt){
  var da=SH.ang;
  SH.vx+=(-0.6*(SH.x-SH.hx)-0.6*SH.vx)*dt;SH.vz+=(-0.6*(SH.z-SH.hz)-0.6*SH.vz)*dt;
  SH.av+=(-1.6*da-1.1*SH.av)*dt;
  var sp=Math.hypot(SH.vx,SH.vz);if(sp>16){SH.vx*=16/sp;SH.vz*=16/sp;}
  if(SH.av>3.5)SH.av=3.5;else if(SH.av<-3.5)SH.av=-3.5;
  SH.x+=SH.vx*dt;SH.z+=SH.vz*dt;SH.ang+=SH.av*dt;
  if(SH.ang>Math.PI)SH.ang-=Math.PI*2;else if(SH.ang<-Math.PI)SH.ang+=Math.PI*2;
  shipWalls(function(cx,cz,cr){
    var d=Math.hypot(cx,cz)||1e-3,min=RR+cr;
    if(d>=min)return;
    var nx=cx/d,nz=cz/d;
    SH.x+=nx*(min-d);SH.z+=nz*(min-d);
    var j=shipBump(cx-nx*cr,cz-nz*cr,-nx,-nz,0,0,1e9,0.55);
    if(j>0)shipHitFx(j*0.6,cx-nx*cr,cz-nz*cr);
  });
}

