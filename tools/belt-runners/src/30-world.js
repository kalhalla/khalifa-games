/* ---------- renderer, camera, lights ---------- */
var renderer=new THREE.WebGLRenderer({antialias:true});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
document.body.prepend(renderer.domElement);
var scene=new THREE.Scene();
scene.background=new THREE.Color(0x05060d);
scene.fog=new THREE.Fog(0x141c3e,38,210); /* blue haze: far things fade and cool, which is how the eye reads distance */
var camBaseFov=90,shake=0,slowT=0,swoopT=0,camZoomU=1;
var cam=new THREE.PerspectiveCamera(90,1,0.1,600);
/* a normal lens, low and behind the haul: near things are big, far things are small, and hulls have sides */
function resize(){
  var w=window.innerWidth,h=window.innerHeight,a=w/h;
  renderer.setSize(w,h);cam.aspect=a;
  camBaseFov=a<1?Math.min(82,66+(1-a)*26):58;cam.fov=camBaseFov;
  cam.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
scene.add(new THREE.HemisphereLight(0x7f97ff,0x2a1c30,0.3));
/* hard warm sun that slowly circles, plus a cold rim light from the other side */
var sun=new THREE.DirectionalLight(0xffe6c4,2.1);sun.position.set(8,20,6);scene.add(sun);scene.add(sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
var sc=sun.shadow.camera;sc.left=-26;sc.right=26;sc.top=26;sc.bottom=-26;sc.near=1;sc.far=120;
sun.shadow.bias=-0.0006;sun.shadow.normalBias=0.05;
var rim=new THREE.DirectionalLight(0x5f9cff,1.1);scene.add(rim);
/* everything in play lives in W, which tumbles slowly against the fixed stars */
var W=new THREE.Group();scene.add(W);
var CALM=false;try{CALM=window.matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(_){}
/* a tiny made-up room of lights, blurred once at start-up, so metal, visors and the diamond have something to reflect */
var ENV=null;
try{(function(){
  var es=new THREE.Scene(),pg=new THREE.PMREMGenerator(renderer);
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50,16,10),new THREE.MeshBasicMaterial({color:0x0a1030,side:THREE.BackSide})));
  [[0xfff0d0,14,14,20,16,18],[0x4f8cff,12,20,-24,6,-14],[0xb060ff,16,8,4,-20,-20],[0xffffff,3,24,-10,18,20],[0x35d0ff,10,6,22,-6,-20]].forEach(function(q){
    var m=new THREE.Mesh(new THREE.PlaneGeometry(q[1],q[2]),new THREE.MeshBasicMaterial({color:q[0],side:THREE.DoubleSide}));m.position.set(q[3],q[4],q[5]);m.lookAt(0,0,0);es.add(m);});
  ENV=pg.fromScene(es,0.015).texture;pg.dispose();
})();}catch(_){ENV=null;}
function glowTex(){var cv=document.createElement('canvas');cv.width=cv.height=64;var cx=cv.getContext('2d'),g=cx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=g;cx.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);}
var GLOW=glowTex();
function mkGlow(col,size,op){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.set(size,size,1);sp.raycast=function(){};return sp;}

/* ---------- particles (sparks, puffs, exhaust, confetti) ---------- */
var pgeoRef=null,PN=380,pp=new Float32Array(PN*3),pc=new Float32Array(PN*3),pv=new Float32Array(PN*3),pl=new Float32Array(PN),pm=new Float32Array(PN),pb=new Float32Array(PN*3),pi=0;
(function(){
  var g=pgeoRef=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pp,3));g.setAttribute('color',new THREE.BufferAttribute(pc,3));
  var cv=document.createElement('canvas');cv.width=cv.height=32;
  var cx=cv.getContext('2d'),gr=cx.createRadialGradient(16,16,0,16,16,16);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=gr;cx.fillRect(0,0,32,32);
  var pts=new THREE.Points(g,new THREE.PointsMaterial({size:0.55,map:new THREE.CanvasTexture(cv),vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));
  pts.frustumCulled=false;W.add(pts);
  for(var i=0;i<PN;i++)pp[i*3+1]=-999;
})();
function emit(x,y,z,vx,vy,vz,life,r,g,b){
  var i=pi;pi=(pi+1)%PN;
  pp[i*3]=x;pp[i*3+1]=y;pp[i*3+2]=z;pv[i*3]=vx;pv[i*3+1]=vy;pv[i*3+2]=vz;
  pl[i]=pm[i]=life;pb[i*3]=r;pb[i*3+1]=g;pb[i*3+2]=b;
}
function burst(x,y,z,n,sp,life,r,g,b){
  for(var i=0;i<n;i++){
    var a=rnd()*Math.PI*2,e=(rnd()-0.5)*Math.PI,m=sp*(0.3+rnd()*0.7);
    emit(x,y,z,Math.cos(a)*Math.cos(e)*m,Math.sin(e)*m,Math.sin(a)*Math.cos(e)*m,life*(0.6+rnd()*0.6),r,g,b);
  }
}
function updParticles(dt){
  for(var i=0;i<PN;i++){
    if(pl[i]<=0)continue;
    pl[i]-=dt;
    if(pl[i]<=0){pp[i*3+1]=-999;pc[i*3]=pc[i*3+1]=pc[i*3+2]=0;continue;}
    pp[i*3]+=pv[i*3]*dt;pp[i*3+1]+=pv[i*3+1]*dt;pp[i*3+2]+=pv[i*3+2]*dt;
    var k=pl[i]/pm[i];pc[i*3]=pb[i*3]*k;pc[i*3+1]=pb[i*3+1]*k;pc[i*3+2]=pb[i*3+2]*k;
  }
  pgeoRef.attributes.position.needsUpdate=true;pgeoRef.attributes.color.needsUpdate=true;
}

/* ---------- speed streaks: dust that rushes past at many depths ---------- */
var DN=150,dust=[],dpos=new Float32Array(DN*6),dcol=new Float32Array(DN*6),windV=new THREE.Vector3(-0.8,-0.22,0.55).normalize();
var dgeo=new THREE.BufferGeometry();
(function(){
  dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));dgeo.setAttribute('color',new THREE.BufferAttribute(dcol,3));
  var l=new THREE.LineSegments(dgeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  l.frustumCulled=false;scene.add(l);
  for(var i=0;i<DN;i++)dust.push({x:(rnd()-0.5)*110,y:(rnd()-0.5)*52,z:(rnd()-0.5)*110,s:5+rnd()*rnd()*28,b:0.25+rnd()*0.55});
})();
function updDust(dt,hsp){
  var i,d,len,k=1+hsp*0.05;
  for(i=0;i<DN;i++){
    d=dust[i];
    d.x+=windV.x*d.s*k*dt;d.y+=windV.y*d.s*k*dt;d.z+=windV.z*d.s*k*dt;
    if(d.x-tgtW.x>55)d.x-=110;else if(d.x-tgtW.x<-55)d.x+=110;
    if(d.y-tgtW.y>28)d.y-=52;else if(d.y-tgtW.y<-26)d.y+=52;
    if(d.z-tgtW.z>55)d.z-=110;else if(d.z-tgtW.z<-55)d.z+=110;
    len=d.s*0.085*k;
    dpos[i*6]=d.x;dpos[i*6+1]=d.y;dpos[i*6+2]=d.z;
    dpos[i*6+3]=d.x-windV.x*len;dpos[i*6+4]=d.y-windV.y*len;dpos[i*6+5]=d.z-windV.z*len;
    dcol[i*6]=d.b*0.8;dcol[i*6+1]=d.b*0.9;dcol[i*6+2]=d.b;
  }
  dgeo.attributes.position.needsUpdate=true;dgeo.attributes.color.needsUpdate=true;
}

/* the sky: a painted band of nebula and stars on a far sphere. It wheels as the asteroid tumbles. */
var sky=new THREE.Group();scene.add(sky);
(function(){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=512;var cx=cv.getContext('2d'),i,x,y,q,g;
  g=cx.createLinearGradient(0,0,0,512);g.addColorStop(0,'#04050f');g.addColorStop(0.45,'#0b1030');g.addColorStop(0.62,'#140f30');g.addColorStop(1,'#050612');cx.fillStyle=g;cx.fillRect(0,0,1024,512);
  cx.globalCompositeOperation='lighter';cx.globalAlpha=0.7;
  var cols=['40,70,190','110,50,170','190,80,110','30,120,170'];
  for(i=0;i<90;i++){
    x=rnd()*1024;y=256+Math.sin(x/1024*Math.PI*2)*70+(rnd()+rnd()-1)*110;q=40+rnd()*110;
    for(var w=-1;w<=1;w++){g=cx.createRadialGradient(x+w*1024,y,0,x+w*1024,y,q);var c=cols[i%4];g.addColorStop(0,'rgba('+c+',.13)');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.fillRect(0,0,1024,512);}
  }
  var tx=new THREE.CanvasTexture(cv);
  var dome=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.MeshBasicMaterial({map:tx,color:0x8d8d9c,side:THREE.BackSide,fog:false,depthWrite:false}));dome.renderOrder=-10;sky.add(dome);
  [[620,1.3,0.75],[130,2.4,1]].forEach(function(k){
    var pos=new Float32Array(k[0]*3),col=new Float32Array(k[0]*3);
    for(i=0;i<k[0];i++){var u=rnd()*Math.PI*2,v=Math.acos(2*rnd()-1),b=0.35+rnd()*0.65,h=rnd();
      pos[i*3]=380*Math.sin(v)*Math.cos(u);pos[i*3+1]=380*Math.cos(v);pos[i*3+2]=380*Math.sin(v)*Math.sin(u);
      col[i*3]=b*(h<0.3?0.7:1);col[i*3+1]=b*0.9;col[i*3+2]=b*(h>0.8?0.65:1);}
    var ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.BufferAttribute(pos,3));ge.setAttribute('color',new THREE.BufferAttribute(col,3));
    sky.add(new THREE.Points(ge,new THREE.PointsMaterial({size:k[1],vertexColors:true,sizeAttenuation:false,fog:false,transparent:true,opacity:k[2],depthWrite:false})));
  });
  /* a banded planet low on the horizon, with an atmosphere round its edge */
  var pc=document.createElement('canvas');pc.width=8;pc.height=128;var px=pc.getContext('2d');
  for(i=0;i<128;i++){var bnd=0.5+0.28*Math.sin(i*0.21)+0.18*Math.sin(i*0.63+1)+0.08*Math.sin(i*1.7);px.fillStyle='rgb('+Math.round(50+bnd*90)+','+Math.round(70+bnd*85)+','+Math.round(135+bnd*90)+')';px.fillRect(0,i,8,1);}
  var P=new THREE.Group();P.position.set(-115,28,-270);P.rotation.set(0.35,0,0.32);sky.add(P);
  P.add(new THREE.Mesh(new THREE.SphereGeometry(62,48,32),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(pc),fog:false})));
  P.add(new THREE.Mesh(new THREE.SphereGeometry(66,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(dot(normalize(n),normalize(v)),0.,1.)*1.9,2.4);gl_FragColor=vec4(.3,.55,1.,1.)*f*.55;}'})));
  var rc=document.createElement('canvas');rc.width=256;rc.height=1;var rx=rc.getContext('2d');
  for(i=0;i<256;i++){var al=Math.max(0,Math.sin(i/256*Math.PI))*(0.45+0.4*Math.sin(i*0.19)*Math.sin(i*0.057));rx.fillStyle='rgba(235,210,170,'+Math.max(0,al).toFixed(3)+')';rx.fillRect(i,0,1,1);}
  var rg=new THREE.RingGeometry(80,132,96,1),up=rg.attributes.position,uu=rg.attributes.uv;for(i=0;i<up.count;i++)uu.setXY(i,(Math.hypot(up.getX(i),up.getY(i))-80)/52,0.5);
  var ring=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(rc),transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));ring.rotation.x=Math.PI/2;P.add(ring);
})();

/* the belt: a field of rocks above, beneath and beyond the play layer. It never touches the game; it is there so that
   moving feels like moving through somewhere. Two draw calls for the lot. */
var belt=new THREE.Group();W.add(belt);
(function(){
  var o=new THREE.Object3D(),cc=new THREE.Color();
  for(var k=0;k<2;k++){
    var g=new THREE.IcosahedronGeometry(1,k?1:2);lump(g,0.16,k*3.1+0.8);
    var n=k?190:70,im=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:1}),n);
    for(var i=0;i<n;i++){
      var a=rnd()*Math.PI*2,d=k?14+Math.sqrt(rnd())*105:34+Math.sqrt(rnd())*110,y=-9-rnd()*rnd()*44,sz=k?0.35+rnd()*rnd()*1.7:2+rnd()*rnd()*8;
      if(d>62&&rnd()<0.45)y=(rnd()-0.5)*46;
      if(d<=62)y-=sz;
      o.position.set(Math.cos(a)*d,y,Math.sin(a)*d);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.set(sz,sz*(0.6+rnd()*0.4),sz*(0.75+rnd()*0.4));o.updateMatrix();
      im.setMatrixAt(i,o.matrix);im.setColorAt(i,cc.setHSL(0.05+rnd()*0.05,0.12+rnd()*0.14,0.26+rnd()*0.16));
    }
    im.frustumCulled=false;belt.add(im);
  }
})();

/* the rock: a lumpy ball floating in space */
var rockGeo=new THREE.IcosahedronGeometry(RR,13);
(function(){
  var pa=rockGeo.attributes.position,col=new Float32Array(pa.count*3),cr=[],i,j;
  for(i=0;i<17;i++){var u=rnd()*2-1,a=rnd()*6.283,q=Math.sqrt(1-u*u);cr.push([q*Math.cos(a),u,q*Math.sin(a),0.14+rnd()*rnd()*0.3]);}
  for(i=0;i<pa.count;i++){
    var x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i),l=Math.hypot(x,y,z)||1,nx=x/l,ny=y/l,nz=z/l;
    var n=0.98+0.055*Math.sin(nx*6.6+nz*4.2)+0.045*Math.sin(ny*10+nx*5.4)+0.035*Math.sin(nz*7.8-ny*4.8)+0.012*Math.sin(nx*31+ny*17)*Math.sin(nz*27-nx*9),sh=0;
    for(j=0;j<cr.length;j++){var c=cr[j],d=Math.acos(Math.max(-1,Math.min(1,nx*c[0]+ny*c[1]+nz*c[2])))/c[3];
      if(d<1.35){var bowl=d<1?-(1-d*d)*0.24:0,lip=0.05*Math.exp(-Math.pow((d-1.03)/0.16,2));n+=(bowl+lip)*c[3];sh+=d<1?-(1-d*d)*0.35:lip*2.4;}}
    pa.setXYZ(i,nx*RR*n,ny*RR*n,nz*RR*n);
    var t0=Math.max(0.35,Math.min(1.25,0.86+sh+0.1*Math.sin(nx*9+nz*5)));
    col[i*3]=0.60*t0;col[i*3+1]=0.485*t0;col[i*3+2]=0.40*t0;
  }
  rockGeo.setAttribute('color',new THREE.BufferAttribute(col,3));
  rockGeo.computeVertexNormals();
})();
var rock=new THREE.Mesh(rockGeo,new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,flatShading:true,roughness:0.95}));
rock.scale.set(1,0.62,1);rock.castShadow=true;rock.receiveShadow=true;W.add(rock);
(function(){
  var mat=new THREE.MeshStandardMaterial({color:0x5f5044,flatShading:true});
  for(var i=0;i<22;i++){
    var th=rnd()*Math.PI*2,ph=Math.acos(rnd()*0.9+0.05);
    var m=new THREE.Mesh(new THREE.DodecahedronGeometry(0.3+rnd()*0.5,0),mat);
    m.position.set(Math.sin(ph)*Math.cos(th)*RR*0.97,Math.cos(ph)*RR*0.97,Math.sin(ph)*Math.sin(th)*RR*0.97);
    m.scale.set(1,0.5,1);m.castShadow=true;m.receiveShadow=true;
    rock.add(m);
  }
})();

/* bits of the asteroid drifting off into space (visual only for now) */
var debris=[],emitAcc=0,debrisM=null,ZEROM=new THREE.Matrix4().makeScale(0,0,0);
(function(){
  var dmat=new THREE.MeshStandardMaterial({color:0x8a7867,flatShading:true});
  debrisM=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.36,0),dmat,56);debrisM.castShadow=true;debrisM.receiveShadow=true;debrisM.frustumCulled=false;W.add(debrisM);
  for(var i=0;i<56;i++){
    var m=new THREE.Object3D();m.visible=false;
    debris.push({m:m,on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0});
  }
})();
function spawnDebris(scatter,ox,oz){
  for(var i=0;i<debris.length;i++){
    var d=debris[i];if(d.on)continue;
    var a=rnd()*Math.PI*2,r=scatter?RR+1+rnd()*24:RR*0.98,sp=0.5+rnd()*2.2;
    d.x=Math.cos(a)*r;d.z=Math.sin(a)*r;d.y=(rnd()-0.5)*(scatter?16:1.2);
    var big=rnd()<0.08,sc=big?2.2+rnd()*1.6:0.6+rnd()*1.2;
    d.m.scale.set(sc,sc*(0.6+rnd()*0.5),sc);
    d.vx=Math.cos(a)*sp-Math.sin(a)*(rnd()-0.5)*0.8;d.vz=Math.sin(a)*sp+Math.cos(a)*(rnd()-0.5)*0.8;d.vy=(rnd()-0.5)*2.2;
    if(ox!==undefined){d.x=ox+(rnd()-0.5)*2;d.z=oz+(rnd()-0.5)*2;d.y=rnd()*2;d.vx=(rnd()-0.5)*9;d.vz=-2-rnd()*7;d.vy=(rnd()-0.2)*6;}
    d.rx=(rnd()-0.5)*1.4;d.ry=(rnd()-0.5)*1.4;d.rz=(rnd()-0.5)*1.4;
    d.on=true;d.m.visible=true;d.m.position.set(d.x,d.y,d.z);
    return;
  }
}
function updateDebris(dt,live){
  if(live){
    emitAcc+=dt*(0.5+0.5*TIER+t*0.01);
    while(emitAcc>=1){emitAcc-=1;spawnDebris(false);}
  }
  for(var i=0;i<debris.length;i++){
    var d=debris[i];if(!d.on)continue;
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    d.m.position.set(d.x,d.y,d.z);
    d.m.rotation.x+=d.rx*dt;d.m.rotation.y+=d.ry*dt;d.m.rotation.z+=d.rz*dt;
    if(Math.hypot(d.x,d.z)>70){d.on=false;d.m.visible=false;}
  }
  for(i=0;i<debris.length;i++){d=debris[i];if(d.on){d.m.updateMatrix();debrisM.setMatrixAt(i,d.m.matrix);}else debrisM.setMatrixAt(i,ZEROM);}
  debrisM.instanceMatrix.needsUpdate=true;
}
function scatterDebris(){
  for(var i=0;i<debris.length;i++){debris[i].on=false;debris[i].m.visible=false;}
  for(var j=0;j<16;j++)spawnDebris(true);
}
/* called when a level loads: dress the world for sector 0, 1 or 2 */
function applySector(sec){}

