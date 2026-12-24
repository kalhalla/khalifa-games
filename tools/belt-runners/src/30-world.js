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
var wlHemi=new THREE.HemisphereLight(0x7f97ff,0x2a1c30,0.3);scene.add(wlHemi);
/* hard warm sun that slowly circles, plus a cold rim light from the other side */
var sun=new THREE.DirectionalLight(0xffe6c4,2.1);sun.position.set(8,20,6);scene.add(sun);scene.add(sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
var sc=sun.shadow.camera;sc.left=-26;sc.right=26;sc.top=26;sc.bottom=-26;sc.near=1;sc.far=120;
sun.shadow.bias=-0.0012;sun.shadow.normalBias=0.11;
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
var dgeo=new THREE.BufferGeometry(),wlDust=[0.8,0.9,1,1]; /* tint and streak length, set per sector */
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
    len=d.s*0.085*k*wlDust[3];
    dpos[i*6]=d.x;dpos[i*6+1]=d.y;dpos[i*6+2]=d.z;
    dpos[i*6+3]=d.x-windV.x*len;dpos[i*6+4]=d.y-windV.y*len;dpos[i*6+5]=d.z-windV.z*len;
    dcol[i*6]=d.b*wlDust[0];dcol[i*6+1]=d.b*wlDust[1];dcol[i*6+2]=d.b*wlDust[2];
  }
  dgeo.attributes.position.needsUpdate=true;dgeo.attributes.color.needsUpdate=true;
}

/* the sky: a painted band of nebula and stars on a far sphere. It wheels as the asteroid tumbles. */
var sky=new THREE.Group(),wlDome=null,wlSkyG=[new THREE.Group(),null,null];scene.add(sky);sky.add(wlSkyG[0]);
(function(){
  var i;
  wlDome=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.MeshBasicMaterial({color:0x8d8d9c,side:THREE.BackSide,fog:false,depthWrite:false}));wlDome.renderOrder=-10;sky.add(wlDome);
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
  var P=new THREE.Group();P.position.set(-112,-22,-272);P.rotation.set(0.35,0,0.32);wlSkyG[0].add(P);
  P.add(new THREE.Mesh(new THREE.SphereGeometry(62,48,32),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(pc),fog:false})));
  P.add(new THREE.Mesh(new THREE.SphereGeometry(66,48,32),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,
    vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(m.xyz);gl_Position=projectionMatrix*m;}',
    fragmentShader:'varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(dot(normalize(n),normalize(v)),0.,1.)*1.9,2.4);gl_FragColor=vec4(.3,.55,1.,1.)*f*.55;}'})));
  var rc=document.createElement('canvas');rc.width=256;rc.height=1;var rx=rc.getContext('2d');
  for(i=0;i<256;i++){var al=Math.max(0,Math.sin(i/256*Math.PI))*(0.45+0.4*Math.sin(i*0.19)*Math.sin(i*0.057));rx.fillStyle='rgba(235,210,170,'+Math.max(0,al).toFixed(3)+')';rx.fillRect(i,0,1,1);}
  var rg=new THREE.RingGeometry(80,132,96,1),up=rg.attributes.position,uu=rg.attributes.uv;for(i=0;i<up.count;i++)uu.setXY(i,(Math.hypot(up.getX(i),up.getY(i))-80)/52,0.5);
  var ring=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(rc),transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));ring.rotation.x=Math.PI/2;P.add(ring);
})();

/* ---------- small builders shared by the world, the ship and the gem ---------- */
/* glue many small shapes into one draw call. Each part: {g:geometry, c:colour, m:matrix, uv:[u0,v0,u1,v1]} */
function wlMerge(parts){
  var n=0,i,j,k=0,P,N,C,U,cc=new THREE.Color(),v=new THREE.Vector3(),nm=new THREE.Matrix3(),out=new THREE.BufferGeometry();
  for(i=0;i<parts.length;i++){var g0=parts[i].g;if(g0.index){parts[i].g=g0.toNonIndexed();g0.dispose();}n+=parts[i].g.attributes.position.count;}
  P=new Float32Array(n*3);N=new Float32Array(n*3);C=new Float32Array(n*3);U=new Float32Array(n*2);
  for(i=0;i<parts.length;i++){
    var q=parts[i],a=q.g.attributes;cc.setHex(q.c===undefined?0xffffff:q.c);if(q.m)nm.getNormalMatrix(q.m);
    for(j=0;j<a.position.count;j++,k++){
      v.fromBufferAttribute(a.position,j);if(q.m)v.applyMatrix4(q.m);P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;
      v.fromBufferAttribute(a.normal,j);if(q.m)v.applyMatrix3(nm).normalize();N[k*3]=v.x;N[k*3+1]=v.y;N[k*3+2]=v.z;
      C[k*3]=cc.r;C[k*3+1]=cc.g;C[k*3+2]=cc.b;
      if(a.uv&&q.uv){U[k*2]=q.uv[0]+(q.uv[2]-q.uv[0])*a.uv.getX(j);U[k*2+1]=q.uv[1]+(q.uv[3]-q.uv[1])*a.uv.getY(j);}
    }
    q.g.dispose();
  }
  out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('color',new THREE.BufferAttribute(C,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));
  return out;
}
var wlObj=new THREE.Object3D();
function wlMat(x,y,z,rx,ry,rz,sx,sy,sz){wlObj.position.set(x,y,z);wlObj.rotation.set(rx||0,ry||0,rz||0);wlObj.scale.set(sx||1,sy||sx||1,sz||sx||1);wlObj.updateMatrix();return wlObj.matrix.clone();}
/* a six-sided crystal standing on the origin, pointing up */
function wlCrystal(r,h){var g=new THREE.LatheGeometry([[0.001,-0.12*h],[r*0.8,0],[r,h*0.62],[0.001,h]].map(function(q){return new THREE.Vector2(q[0],q[1]);}),6).toNonIndexed();g.computeVertexNormals();return g;}
/* a made-up random stream with its own seed, so a shape is the same on every device */
function wlSeed(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}

/* one tiling texture feeds every rock: red is grain, green is the distance to the nearest crack, blue and alpha are the slope of the grain.
   The slope is worked out here, from full-precision heights: taking it in the shader from 8-bit heights drew black dotted contour lines. */
var wlTex=(function(){
  var S=256,d=new Uint8Array(S*S*4),R=wlSeed(4242),G=6,cx=[],cy=[],i,x,y,o,lat=[],hh=new Float32Array(S*S);
  for(i=0;i<G*G;i++){cx.push(R());cy.push(R());}
  [8,16,32,64].forEach(function(n){var a=new Float32Array(n*n);for(var j=0;j<n*n;j++)a[j]=R();lat.push([n,a]);});
  for(y=0;y<S;y++)for(x=0;x<S;x++){
    var h=0,amp=0.5;
    for(o=0;o<4;o++){var n=lat[o][0],a=lat[o][1],fx=x/S*n,fy=y/S*n,ix=Math.floor(fx),iy=Math.floor(fy),u=fx-ix,v=fy-iy,i1=(ix+1)%n,j1=(iy+1)%n;u=u*u*(3-2*u);v=v*v*(3-2*v);
      h+=amp*((a[iy*n+ix]*(1-u)+a[iy*n+i1]*u)*(1-v)+(a[j1*n+ix]*(1-u)+a[j1*n+i1]*u)*v);amp*=0.55;}
    var wx=x/S*G+(h-0.5)*0.55,wy=y/S*G+(h-0.5)*0.4,gx=Math.floor(wx),gy=Math.floor(wy),f1=9,f2=9;
    for(var p=-1;p<=1;p++)for(var q=-1;q<=1;q++){var c=((gy+q+G)%G)*G+(gx+p+G)%G,dx=gx+p+cx[c]-wx,dy=gy+q+cy[c]-wy,ds=Math.sqrt(dx*dx+dy*dy);if(ds<f1){f2=f1;f1=ds;}else if(ds<f2)f2=ds;}
    i=(y*S+x)*4;d[i]=Math.max(0,Math.min(255,(h-0.2)*1.45*255));d[i+1]=Math.min(255,(f2-f1)*2*255);hh[y*S+x]=h;
  }
  for(y=0;y<S;y++)for(x=0;x<S;x++){i=(y*S+x)*4;d[i+2]=Math.max(0,Math.min(255,127.5+(hh[y*S+(x+1)%S]-hh[y*S+(x+S-1)%S])*900));d[i+3]=Math.max(0,Math.min(255,127.5+(hh[((y+1)%S)*S+x]-hh[((y+S-1)%S)*S+x])*900));}
  var t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
})();
/* rock, ice and slag are one material with different numbers, so changing sector never compiles a shader */
function wlRockMat(opt,scale){
  var m=new THREE.MeshStandardMaterial(opt);m.roughness=0.95;return wlRockPatch(m,scale);
}
function wlRockPatch(m,scale){
  var u={wT:{value:wlTex},wS:{value:scale},wC:{value:new THREE.Vector4(0.1,0.3,0.3,0.4)},wCol:{value:new THREE.Color(0x000000)},wGlow:{value:new THREE.Color(0x000000)},wRim:{value:new THREE.Color(0x000000)}};
  m.userData.wl=u;
  m.onBeforeCompile=function(sh){
    for(var k in u)sh.uniforms[k]=u[k];
    sh.vertexShader='varying vec3 wP;varying vec3 wN;uniform float wS;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwP=position*wS;wN=normal;');
    sh.fragmentShader='varying vec3 wP;varying vec3 wN;uniform sampler2D wT;uniform vec4 wC;uniform vec3 wCol,wGlow,wRim;uniform mat3 normalMatrix;\n'+sh.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nvec3 ww=abs(normalize(wN));ww*=ww;ww*=ww;ww/=ww.x+ww.y+ww.z;vec4 wx=texture2D(wT,wP.zy),wy=texture2D(wT,wP.xz+.37),wz=texture2D(wT,wP.xy+.71);vec2 wa=wx.rg*ww.x+wy.rg*ww.y+wz.rg*ww.z;\nfloat wk=(1.-smoothstep(0.,wC.x,wa.g))*step(.01,wC.y);wk*=wk*(3.-2.*wk);diffuseColor.rgb*=1.+wC.w*(wa.r-.5)*2.;diffuseColor.rgb=mix(diffuseColor.rgb,wCol,wk*wC.y);')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 wg=vec3(0.,wx.a-.5,wx.b-.5)*ww.x+vec3(wy.b-.5,0.,wy.a-.5)*ww.y+vec3(wz.b-.5,wz.a-.5,0.)*ww.z;normal=normalize(normal-normalMatrix*wg*wC.z/length(normalMatrix[0]));}')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat hot=smoothstep(.25,.75,texture2D(wT,wP.xz*.31+wP.y*.17).r);totalEmissiveRadiance+=wGlow*(wk*wk*(.35+1.5*hot)+(1.-smoothstep(0.,wC.x*3.5,wa.g))*.16*hot);totalEmissiveRadiance+=wRim*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);');
  };
  return m;
}
/* c: crack width, crack strength, bump, grain contrast. */
function wlRockSet(m,c,col,glow,gk,rimc,rk){var u=m.userData.wl;u.wC.value.set(c[0],c[1],c[2],c[3]);u.wCol.value.setHex(col);u.wGlow.value.setHex(glow).multiplyScalar(gk);u.wRim.value.setHex(rimc).multiplyScalar(rk);}

/* the belt: a field of rocks above, beneath and beyond the play layer. It never touches the game; it is there so that
   moving feels like moving through somewhere. Two draw calls for the lot, and one more for the wrecks of sector 2. */
var belt=new THREE.Group(),wlBelt=[],wlBeltG=[[],[],[]],wlWreck=null,wlBeltM=wlRockMat({color:0xffffff,flatShading:true},0.42);W.add(belt);
(function(){
  var o=new THREE.Object3D(),cc=new THREE.Color();
  for(var k=0;k<2;k++){
    var g=new THREE.IcosahedronGeometry(1,k?1:2);lump(g,0.16,k*3.1+0.8);wlBeltG[0].push(g);
    var n=k?190:70,im=new THREE.InstancedMesh(g,wlBeltM,n),rl=[];
    for(var i=0;i<n;i++){
      var a=rnd()*Math.PI*2,d=k?14+Math.sqrt(rnd())*105:34+Math.sqrt(rnd())*110,y=-9-rnd()*rnd()*44,sz=k?0.35+rnd()*rnd()*1.7:2+rnd()*rnd()*8;
      if(d>62&&rnd()<0.45)y=(rnd()-0.5)*46;
      if(d<=62)y-=sz;
      o.position.set(Math.cos(a)*d,y,Math.sin(a)*d);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.set(sz,sz*(0.6+rnd()*0.4),sz*(0.75+rnd()*0.4));o.updateMatrix();
      im.setMatrixAt(i,o.matrix);im.setColorAt(i,cc.setHex(0xffffff));rl.push(rnd(),rnd(),rnd());
    }
    im.userData.rl=rl;im.frustumCulled=false;belt.add(im);wlBelt.push(im);
  }
})();
function wlBeltShapes(sec){
  if(wlBeltG[sec].length)return wlBeltG[sec];
  var g,i,q=[],R=wlSeed(77+sec);
  if(sec===1){
    /* clusters of crystals, big, and single shards, small */
    for(i=0;i<6;i++){var a=i*1.05+R(),t=i?0.55+R()*0.5:0;q.push({g:wlCrystal(0.3+R()*0.16,i?0.8+R()*0.5:1.35),m:wlMat(0,-0.25,0,t*Math.cos(a),0,t*Math.sin(a))});}
    g=wlMerge(q);wlBeltG[1]=[g,wlCrystal(0.42,2).translate(0,-0.9,0)];
  }else{
    /* slag: torn, angular lumps */
    for(i=0;i<2;i++){g=new THREE.IcosahedronGeometry(1,i?1:2);lump(g,0.27,i*2.3+5);var p=g.attributes.position;for(var j=0;j<p.count;j++){var s=1-0.16*Math.abs(Math.sin(p.getX(j)*5.1+p.getY(j)*3.3))*Math.abs(Math.cos(p.getZ(j)*4.7));p.setXYZ(j,p.getX(j)*s,p.getY(j)*s,p.getZ(j)*s);}g.computeVertexNormals();wlBeltG[2].push(g);}
  }
  return wlBeltG[sec];
}
/* torn pieces of old ships: a rib cage of curved plate, a snapped spar and a dead engine */
function wlWrecks(){
  var q=[],i,a,im,o=new THREE.Object3D(),R=wlSeed(991);
  for(i=0;i<5;i++)q.push({g:new THREE.TorusGeometry(2.1,0.15,4,14,3.4+R()*1.2),c:i%2?0x2a2428:0x3a2420,m:wlMat(0,0,i*1.25-2.5,0,0,R()*0.5)});
  for(i=0;i<9;i++){a=0.3+R()*3.4;q.push({g:new THREE.CylinderGeometry(2.02,2.02,1.1+R()*0.3,4,1,true,0,0.62),c:[0x4c464e,0x35313a,0x5a2c20][i%3],m:wlMat(0,0,(i%4)*1.25-1.9,Math.PI/2,0,0).multiply(wlMat(0,0,0,0,a,0))});
    q.push({g:new THREE.CylinderGeometry(1.96,1.96,1.1,4,1,true,0,0.62).scale(-1,1,1),c:0x1a161c,m:wlMat(0,0,(i%4)*1.25-1.9,Math.PI/2,0,0).multiply(wlMat(0,0,0,0,a+0.62,0,-1,1,1))});}
  q.push({g:new THREE.BoxGeometry(0.4,0.4,8.4),c:0x2e282c,m:wlMat(-0.3,-2,0.6,0.08,0.1,0.4)},{g:new THREE.CylinderGeometry(0.9,1.25,1.8,10),c:0x242026,m:wlMat(0.4,-0.5,-3.7,1.5,0,0.3)},{g:new THREE.CylinderGeometry(0.8,0.8,0.1,10),c:0xff6a20,m:wlMat(0.4,-0.6,-4.62,1.5,0,0.3)});
  for(i=0;i<3;i++)q.push({g:new THREE.BoxGeometry(2.6+R()*2,0.12,1.4),c:i?0x5a2c20:0x4c464e,m:wlMat((R()-0.5)*4,2+R(),(R()-0.5)*5,R()*2,R()*3,R())});
  im=new THREE.InstancedMesh(wlMerge(q),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:0.7,metalness:0.3,envMap:ENV,envMapIntensity:0.35}),9);
  /* the first few are placed where the camera looks while drilling and while hauling; the rest are scattered */
  var at=[[-40,-17,-22,1.5],[16,-19,-44,1.7],[-16,-24,-66,2.2],[-66,-6,-34,2.2]];
  for(i=0;i<9;i++){a=R()*6.283;var d=30+R()*60,b=at[i]||[Math.cos(a)*d,-12-R()*22,Math.sin(a)*d,1.1+R()*1.4];
    o.position.set(b[0],b[1],b[2]);o.rotation.set(R()*6,R()*6,R()*6);o.scale.setScalar(b[3]);o.updateMatrix();im.setMatrixAt(i,o.matrix);}
  im.frustumCulled=false;belt.add(im);return im;
}

/* ---------- the asteroid ----------
   Three characters (cratered stone, split ice, plated slag) on one mesh. The form is worked out once per sector, then every level turns it
   to a fresh side and scoops out a bowl exactly where the diamond sits, so what is left behind is a real hole. */
var rockGeo=new THREE.IcosahedronGeometry(RR,17),wlU=[],wlIx=null,wlForm=[null,null,null],wlX=null,wlShapeKey='',wlPeb=[null,null,null];
(function(){
  var pa=rockGeo.attributes.position,map={},i,k,l;wlIx=new Uint16Array(pa.count);
  for(i=0;i<pa.count;i++){
    var x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);k=Math.round(x*500)+'_'+Math.round(y*500)+'_'+Math.round(z*500);
    if(map[k]===undefined){map[k]=wlU.length/3;l=Math.hypot(x,y,z);wlU.push(x/l,y/l,z/l);}
    wlIx[i]=map[k];
  }
  rockGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(pa.count*3),3));
})();
var rock=new THREE.Mesh(rockGeo,wlRockMat({color:0xffffff,vertexColors:true},0.13));
rock.scale.set(1,0.62,1);rock.castShadow=true;rock.receiveShadow=true;W.add(rock);
function wlDir(R,ymax){var u=(R()*2-1)*(ymax||1),a=R()*6.283,q=Math.sqrt(1-u*u);return [q*Math.cos(a),u,q*Math.sin(a)];}
function wlFormOf(sec){
  if(wlForm[sec])return wlForm[sec];
  var n=wlU.length/3,rad=new Float32Array(n),shd=new Float32Array(n),i,j,c,d,R=wlSeed([1371,2207,3343][sec]),cr=[],pl=[];
  if(sec===0){for(i=0;i<22;i++){c=wlDir(R,0.85);c.push(i<4?0.42+R()*0.12:0.12+R()*R()*0.24);cr.push(c);}}
  else if(sec===1){for(i=0;i<34;i++){c=wlDir(R);c.push(0.93+R()*0.075);pl.push(c);}}
  else{for(i=0;i<46;i++){c=wlDir(R);c.push(0.95+R()*0.11);pl.push(c);}}
  for(i=0;i<n;i++){
    var x=wlU[i*3],y=wlU[i*3+1],z=wlU[i*3+2],f=1,s=0;
    if(sec===0){
      f=0.985+0.05*Math.sin(x*4.6+z*3.2)+0.035*Math.sin(y*8+x*4.4)-0.05*Math.pow(1-Math.abs(Math.sin(x*5.2-z*3.1+y*4)),3)+0.018*Math.sin(x*15+y*9)*Math.sin(z*13-x*5);
      for(j=0;j<cr.length;j++){c=cr[j];d=Math.acos(Math.max(-1,Math.min(1,x*c[0]+y*c[1]+z*c[2])))/c[3];
        if(d<1.7){var fl=Math.min(1,d/0.62),bowl=d<1?-0.36*(1-Math.pow(d,3)):0,lip=0.13*Math.exp(-Math.pow((d-1.06)/0.17,2)),pk=c[3]>0.4?0.1*Math.exp(-d*d*30):0;f+=(bowl+lip+pk)*c[3];s+=(d<1?-0.42*(1-d*d*0.6):0)+lip*3.6+(d>1.1?0.12*(1.7-d):0);}}
    }else if(sec===1){
      /* the nearest of a set of random planes: broad flat faces that meet at hard edges */
      f=9;for(j=0;j<pl.length;j++){c=pl[j];d=x*c[0]+y*c[1]+z*c[2];if(d>0.2&&c[3]/d<f){f=c[3]/d;s=((j*7)%5)*0.17-0.38+Math.max(0,c[1])*0.75;}}
      f=Math.min(1.09,f);
    }else{
      /* plates that have pulled apart, each at its own height */
      var b1=-9,b2=-9,bi=0;for(j=0;j<pl.length;j++){c=pl[j];d=x*c[0]+y*c[1]+z*c[2]+0.05*Math.sin(x*9+j)*Math.sin(z*8);if(d>b1){b2=b1;b1=d;bi=j;}else if(d>b2)b2=d;}
      d=Math.min(1,(b1-b2)/0.05);f=pl[bi][3]-0.075*(1-d)*(1-d)+0.02*Math.sin(x*17+y*11)*Math.sin(z*14);s=-0.5*(1-d)+((bi*5)%4)*0.07;
    }
    rad[i]=f;shd[i]=s;
  }
  return wlForm[sec]={r:rad,s:shd};
}
var wlTint=[[0.36,0.225,0.145],[0.10,0.29,0.44],[0.070,0.066,0.078]],wlSmooth=[0.62,0.1,0.35];
function wlShape(sec,turn,r){
  var key=sec+'_'+turn+'_'+r;if(key===wlShapeKey)return;wlShapeKey=key;
  var F=wlFormOf(sec),n=wlU.length/3,X=new Float32Array(n*3),S=new Float32Array(n),NN=new Float32Array(n*3),i,k,ca=Math.cos(turn),sa=Math.sin(turn),
      cy=0.95,cz=-(RR+r*0.3),R=r*1.1,cl=cy*cy+cz*cz,tc=wlTint[sec],sm=wlSmooth[sec];
  for(i=0;i<n;i++){
    var x0=wlU[i*3],y=wlU[i*3+1],z0=wlU[i*3+2],x=x0*ca+z0*sa,z=-x0*sa+z0*ca,f=F.r[i],s=F.s[i];
    /* keep the working face tidy: no crater swallows a seam */
    var fr=Math.max(0,Math.min(1,(-z-0.3)*2.2))*Math.max(0,1-Math.abs(y)*1.1);f+=(0.99-f)*fr*0.72;s*=1-fr*0.5;
    /* the bowl. Work in world shape (y squashed) along the line from the middle of the rock */
    var wx=x*f*RR,wy=y*f*RR*0.62,wz=z*f*RR,dl=Math.hypot(wx,wy-cy,wz-cz)/R;
    if(z<0&&dl<1.45){var L=Math.hypot(wx,wy,wz),b=(wy*cy+wz*cz)/L,q=b*b-(cl-R*R);
      if(dl<1&&q>0){f*=Math.max(0.55,(b-Math.sqrt(q))/L);s=-0.5;}else if(dl>=1){var lp=Math.max(0,1-(dl-1)/0.4);f+=0.035*lp*lp*(1+0.7*Math.sin(i*2.4));s+=0.25*lp;}}
    X[i*3]=x*f*RR;X[i*3+1]=y*f*RR;X[i*3+2]=z*f*RR;S[i]=s;
  }
  wlX=X;
  var pa=rockGeo.attributes.position.array,na=rockGeo.attributes.normal.array,co=rockGeo.attributes.color.array,m=wlIx.length,A,B,C,t;
  for(t=0;t<m;t+=3){
    A=wlIx[t]*3;B=wlIx[t+1]*3;C=wlIx[t+2]*3;
    var ux=X[B]-X[A],uy=X[B+1]-X[A+1],uz=X[B+2]-X[A+2],vx=X[C]-X[A],vy=X[C+1]-X[A+1],vz=X[C+2]-X[A+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    var sh=Math.max(0.22,1+(S[A/3]+S[B/3]+S[C/3])/3);
    for(k=0;k<3;k++){var o=(t+k)*3,q0=wlIx[t+k],sv=sec===1?sh:Math.max(0.2,1+S[q0]);
      pa[o]=X[q0*3];pa[o+1]=X[q0*3+1];pa[o+2]=X[q0*3+2];na[o]=nx;na[o+1]=ny;na[o+2]=nz;
      NN[q0*3]+=nx;NN[q0*3+1]+=ny;NN[q0*3+2]+=nz;co[o]=tc[0]*sv;co[o+1]=tc[1]*sv;co[o+2]=tc[2]*sv;}
  }
  /* part facet, part smooth: chunky, but not a grid of triangles */
  for(t=0;t<m;t++){k=wlIx[t]*3;var ql=Math.hypot(NN[k],NN[k+1],NN[k+2])||1;for(i=0;i<3;i++)na[t*3+i]=na[t*3+i]*(1-sm)+NN[k+i]/ql*sm;}
  rockGeo.attributes.position.needsUpdate=rockGeo.attributes.normal.needsUpdate=rockGeo.attributes.color.needsUpdate=true;
  rockGeo.computeBoundingSphere();rockGeo.boundingBox=null;
  wlPebbles(sec,F,turn);
}
/* how far out the surface is along a direction (unit, in the rock's own space) */
function wlSurf(x,y,z){for(var i=0,w=0,s=0;i<wlU.length;i+=3){var d=x*wlU[i]+y*wlU[i+1]+z*wlU[i+2];if(d>0.996){var q=Math.exp((d-1)*1600);w+=q;s+=q*Math.hypot(wlX[i],wlX[i+1],wlX[i+2]);}}return w?s/w:RR;}
/* a crack: a low ridge of light that lies on the surface and tapers to a point at both ends. P: list of [angle, height] */
function wlCrack(P,wid){
  var q=[],n=(P.length-1)*4,i,k,v=[],g=new THREE.BufferGeometry(),a=new THREE.Vector3(),b=new THREE.Vector3();
  for(i=0;i<=n;i++){var u=i/4,j=Math.min(P.length-2,Math.floor(u)),f=u-j,aa=P[j][0]+(P[j+1][0]-P[j][0])*f,ly=(P[j][1]+(P[j+1][1]-P[j][1])*f)/(RR*0.62),h=Math.sqrt(Math.max(0.05,1-ly*ly)),x=h*Math.sin(aa),z=-h*Math.cos(aa),s=wlSurf(x,ly,z);
    q.push({p:new THREE.Vector3(x*s,ly*s*0.62,z*s),n:new THREE.Vector3(x,ly/0.62,z).normalize(),w:wid*Math.pow(Math.sin(Math.PI*Math.min(1,0.06+0.94*i/n)),0.6)*(0.8+0.35*Math.sin(i*2.1))});}
  for(i=0;i<=n;i++){a.subVectors(q[Math.min(n,i+1)].p,q[Math.max(0,i-1)].p);b.crossVectors(a,q[i].n).normalize().multiplyScalar(q[i].w);q[i].l=q[i].p.clone().add(b).addScaledVector(q[i].n,-0.03);q[i].r=q[i].p.clone().sub(b).addScaledVector(q[i].n,-0.03);q[i].t=q[i].p.clone().addScaledVector(q[i].n,0.05+q[i].w*0.3);}
  for(i=0;i<n;i++)[['l','t'],['t','r']].forEach(function(e){var A=q[i][e[0]],B=q[i][e[1]],C=q[i+1][e[0]],E=q[i+1][e[1]];[A,B,C,B,E,C].forEach(function(o){v.push(o.x,o.y,o.z);});});
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();return g;
}
/* boulders, ice spires or slag lying on the surface, clear of the working face. One draw call. */
var wlStone=wlRockMat({color:0xffffff,flatShading:true},0.3);
function wlPebbles(sec,F,turn){
  var i,im=wlPeb[sec],N=sec===1?26:24,R=wlSeed(611+sec*13+Math.round(turn*50)),up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),o=wlObj;
  if(!im){im=wlPeb[sec]=new THREE.InstancedMesh(sec===1?wlCrystal(0.3,1.5):(function(){var g=new THREE.IcosahedronGeometry(0.42,1);lump(g,0.2,sec*2+1);return g;})(),wlStone,N);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;rock.add(im);}
  for(i=0;i<3;i++)if(wlPeb[i])wlPeb[i].visible=i===sec;
  for(i=0;i<N;i++){
    var d,k=0,best=-2,bi=0,j;do{d=wlDir(R);}while((d[2]<-0.45&&Math.abs(d[1])<0.75)&&k++<20);
    /* sit it on the real surface */
    var ca=Math.cos(turn),sa=Math.sin(turn),x0=d[0]*ca-d[2]*sa,z0=d[0]*sa+d[2]*ca;for(j=0;j<wlU.length;j+=3){var dt=x0*wlU[j]+d[1]*wlU[j+1]+z0*wlU[j+2];if(dt>best){best=dt;bi=j/3;}}
    n.set(d[0],d[1],d[2]);o.position.copy(n).multiplyScalar(F.r[bi]*RR*(sec===1?0.985:1));
    if(sec===1){n.x+=(R()-0.5)*0.9;n.z+=(R()-0.5)*0.9;n.normalize();o.quaternion.setFromUnitVectors(up,n);var h=0.35+R()*R()*0.95;o.scale.set(h*(0.8+R()*0.5),h/0.8,h);}
    else{o.rotation.set(R()*6,R()*6,R()*6);var q=0.35+R()*R()*1.5;o.scale.set(q,q*(0.7+R()*0.6),q*(0.8+R()*0.5));}
    o.updateMatrix();im.setMatrixAt(i,o.matrix);
  }
  im.instanceMatrix.needsUpdate=true;
}

/* bits of the asteroid drifting off into space (visual only for now) */
var debris=[],emitAcc=0,debrisM=null,ZEROM=new THREE.Matrix4().makeScale(0,0,0);
(function(){
  var dmat=new THREE.MeshStandardMaterial({color:0x8a7867,flatShading:true});
  var dg=new THREE.DodecahedronGeometry(0.36,0);lump(dg,0.3,2.2);debrisM=new THREE.InstancedMesh(dg,dmat,56);debrisM.castShadow=true;debrisM.receiveShadow=true;debrisM.frustumCulled=false;W.add(debrisM);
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
/* ---------- sectors ----------
   Everything that makes one place different from another is a number in this table. */
var wlSec=-1,wlSkyT=[null,null,null],WLS=[
  {bg:0x05060d,fog:[0x141c3e,38,210],sun:[0xffdcb0,2.25],rim:[0x5f9cff,1.15],hemi:[0x7f97ff,0x2a1c30,0.32],dome:0x9696a4,
   sky:['#070920','#0d1238','#130f38','#060716'],neb:['50,80,220','120,60,190','200,90,110','35,120,190'],
   dust:[0.8,0.9,1,1],belt:[0.055,0.05,0.3,0.2,0.15,0.17],rock:[[0.1,0,1.5,0.45],0x1c100a,0,0,0x3a5cff,0.10],bits:0x7a5438,stone:0x6b4a34,inc:0x7d5a42,
   gem:[0x0453d8,0x16b4ff,0xc8f6ff],seam:[1,0.6,0.1],seamHot:[1,0.95,0.7]},
  {bg:0x04161c,fog:[0x1b6a7c,46,250],sun:[0xf2fbff,1.85],rim:[0x35e6e0,1.25],hemi:[0xa8f0ff,0x0c3a4c,0.38],dome:0xa2b0b2,
   sky:['#04202a','#064650','#04303e','#021420'],neb:['30,180,170','20,120,160','90,210,190','10,80,130'],
   dust:[0.75,1,1,0.5],belt:[0.52,0.04,0.35,0.2,0.5,0.22],rock:[[0.13,0.5,0.45,0.22],0xb8f0ff,0x3fd8ff,0.03,0x30c8ff,0.3],bits:0x9fd6e6,stone:0x4aa6cc,inc:0x4f7f98,
   gem:[0x9a0a8c,0xff3f9e,0xffd9f0],seam:[1,0.5,0.05],seamHot:[1,0.92,0.6]},
  {bg:0x12040a,fog:[0x5a1a2c,42,230],sun:[0xffd0a8,2.4],rim:[0xff3a7c,1.6],hemi:[0xb87a9a,0x3a1010,0.42],dome:0xa89494,
   sky:['#1c0620','#3c0c28','#3c1012','#1a060c'],neb:['220,60,40','200,30,110','235,100,30','120,20,80'],
   dust:[1.3,0.5,0.14,0.35],belt:[0.99,0.05,0.12,0.1,0.10,0.10],rock:[[0.13,0.6,1.5,0.4],0x0a0405,0xff5410,1.7,0xff3a58,0.16],bits:0x3a2e30,stone:0x2b2224,inc:0x4a3634,
   gem:[0x007a4a,0x12f08a,0xe0ffec],seam:[0.12,0.85,1],seamHot:[0.75,1,1]}
];
function wlPaintSky(sec){
  if(wlSkyT[sec])return wlSkyT[sec];
  var q=WLS[sec],cv=document.createElement('canvas');cv.width=1024;cv.height=512;var cx=cv.getContext('2d'),i,x,y,r,g,w;
  g=cx.createLinearGradient(0,0,0,512);q.sky.forEach(function(c,k){g.addColorStop([0,0.42,0.64,1][k],c);});cx.fillStyle=g;cx.fillRect(0,0,1024,512);
  cx.globalCompositeOperation='lighter';cx.globalAlpha=0.75;
  function blob(x,y,r,c,a){for(w=-1;w<=1;w++){if(x+w*1024+r<0||x+w*1024-r>1024)continue;g=cx.createRadialGradient(x+w*1024,y,0,x+w*1024,y,r);g.addColorStop(0,'rgba('+c+','+a+')');g.addColorStop(1,'rgba('+c+',0)');cx.fillStyle=g;cx.fillRect(x+w*1024-r,y-r,r*2,r*2);}}
  for(i=0;i<110;i++){x=rnd()*1024;y=285+Math.sin(x/1024*Math.PI*2)*70+(rnd()+rnd()-1)*150;blob(x,y,40+rnd()*110,q.neb[i%4],0.12);}
  if(sec===1){/* curtains of light */
    for(i=0;i<512;i++){x=i*2;y=250+46*Math.sin(x/1024*6.283*2)+20*Math.sin(x/1024*6.283*5+1);r=(60+70*Math.abs(Math.sin(x*0.021)*Math.sin(x*0.047+2)));var al=0.10+0.16*Math.abs(Math.sin(x/1024*6.283*9)*Math.sin(x/1024*6.283*4));
      g=cx.createLinearGradient(0,y-r,0,y+14);g.addColorStop(0,'rgba(90,255,220,0)');g.addColorStop(0.85,'rgba(120,255,225,'+al+')');g.addColorStop(1,'rgba(160,255,255,0)');cx.fillStyle=g;cx.fillRect(x,y-r,2,r+14);}
  }
  if(sec===2){/* smoke lanes across the fire */
    cx.globalCompositeOperation='source-over';for(i=0;i<70;i++){x=rnd()*1024;y=300+Math.sin(x/1024*6.283*2+1)*60+(rnd()-0.5)*90;blob(x,y,24+rnd()*60,'28,6,18',0.26);}
    cx.globalCompositeOperation='lighter';for(i=0;i<160;i++){x=rnd()*1024;y=230+rnd()*230;blob(x,y,1.5+rnd()*2.5,'255,150,60',0.7);}
  }
  /* a pinch of grain stops the slow gradients banding */
  var im=cx.getImageData(0,0,1024,512),d=im.data;for(i=0;i<d.length;i+=4){w=(rnd()-0.5)*5;d[i]+=w;d[i+1]+=w;d[i+2]+=w;}cx.putImageData(im,0,0);
  var tx=new THREE.CanvasTexture(cv);tx.generateMipmaps=false;tx.minFilter=THREE.LinearFilter;return wlSkyT[sec]=tx;
}
/* a soft shell of light round a planet */
function wlAir(r,col){var c=new THREE.Color(col);return new THREE.Mesh(new THREE.SphereGeometry(r,40,24),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms:{c:{value:c}},
  vertexShader:'varying vec3 n;varying vec3 v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(m.xyz);gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying vec3 n;varying vec3 v;uniform vec3 c;void main(){float f=pow(clamp(dot(normalize(n),normalize(v)),0.,1.)*1.9,2.4);gl_FragColor=vec4(c,1.)*f*.6;}'}));}
function wlPlanetTex(w,h,f){var cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d'),im=cx.createImageData(w,h),x,y,o,c=[0,0,0];for(y=0;y<h;y++)for(x=0;x<w;x++){f(x,y,c);o=(y*w+x)*4;im.data[o]=c[0];im.data[o+1]=c[1];im.data[o+2]=c[2];im.data[o+3]=255;}cx.putImageData(im,0,0);return new THREE.CanvasTexture(cv);}
function wlTexAt(x,y,ch){var d=wlTex.image.data;return d[(((y|0)&255)*256+((x|0)&255))*4+ch]/255;}
var wlMoon=false;
function wlSkyThings(sec){
  if(sec===0&&!wlMoon){wlMoon=true;
  /* the ringed planet's moon, on the side you see while drilling */
  var mo=new THREE.Mesh(new THREE.SphereGeometry(13,24,16),new THREE.MeshLambertMaterial({color:0x8f8698,map:wlPlanetTex(256,128,function(x,y,c){var h=wlTexAt(x,y*2,0),k=wlTexAt(x*2,y*4,0);h=h*h*1.1+0.3*k+0.15;c[0]=c[1]=Math.min(255,235*h);c[2]=Math.min(255,250*h);}),fog:false}));mo.position.set(-265,-52,-130);wlSkyG[0].add(mo);}
  if(wlSkyG[sec])return;
  var G=wlSkyG[sec]=new THREE.Group(),i,P=new THREE.Group();sky.add(G);G.add(P);
  if(sec===1){
    /* a pale ice world, split by blue canyons */
    P.position.set(-88,-14,-290);
    P.add(new THREE.Mesh(new THREE.SphereGeometry(44,40,26),new THREE.MeshLambertMaterial({fog:false,map:wlPlanetTex(512,256,function(x,y,c){var h=wlTexAt(x*0.5,y*0.5,0),k=wlTexAt(x*0.5+h*20,y*0.7,1),e=Math.max(0,1-k*5),cap=Math.max(0,Math.abs(y/256-0.5)*2.6-0.75);h=0.62+h*0.4+cap*0.3;c[0]=Math.min(255,175*h*(1-e*0.7));c[1]=Math.min(255,232*h*(1-e*0.35));c[2]=Math.min(255,240*h);})})),wlAir(47.5,0x5ff5e8));
    /* the comet: a white-hot head and two tails, one of dust, one of gas */
    var cv=document.createElement('canvas');cv.width=512;cv.height=128;var cx=cv.getContext('2d'),im=cx.createImageData(512,128),x,y,o;
    for(y=0;y<128;y++)for(x=0;x<512;x++){var u=x/512,v=(y-64)/64,wd=0.05+0.75*Math.pow(u,0.8),a=Math.exp(-Math.pow((v-0.22*u*u)/wd,2)*3.2)*Math.pow(1-u,1.5)*(0.65+0.5*wlTexAt(y*2.2,x*0.12,0)),b=Math.exp(-Math.pow((v+0.42*u)/(0.03+0.10*u),2)*3)*Math.pow(1-u,1.1)*0.75;a*=Math.min(1,u*18);b*=Math.min(1,u*18);
      o=(y*512+x)*4;im.data[o]=Math.min(255,235*a+60*b);im.data[o+1]=Math.min(255,250*a+210*b);im.data[o+2]=Math.min(255,240*a+255*b);im.data[o+3]=255;}
    cx.putImageData(im,0,0);
    var tm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide,toneMapped:false,opacity:0.95}),tl=new THREE.Mesh(new THREE.PlaneGeometry(330,84).translate(165,0,0),tm),C=new THREE.Group();
    C.add(tl);var h1=mkGlow(0xd8fffa,40,0.9),h2=mkGlow(0xffffff,13,1);C.add(h1,h2);C.position.set(-262,-34,-190);C.lookAt(0,0,0);C.rotateZ(0.08);G.add(C);
  }else{
    /* a broken world: black crust, burning seams, and a side blown clean off */
    P.position.set(-122,-20,-265);P.rotation.set(0.2,-0.5,0.25);
    var g=new THREE.SphereGeometry(66,52,34),p=g.attributes.position,n=new THREE.Vector3(),hit=new THREE.Vector3(0.62,0.42,0.66).normalize(),heat=new Float32Array(p.count*3);
    for(i=0;i<p.count;i++){n.fromBufferAttribute(p,i).normalize();var d=Math.acos(Math.min(1,n.dot(hit)))+0.09*Math.sin(n.x*13+n.y*9)+0.06*Math.sin(n.z*21-n.y*17),k=d<0.62?Math.min(1,(0.62-d)*7):0,r=66*(1-0.30*k+0.05*k*Math.sin(n.x*30)*Math.sin(n.y*27));p.setXYZ(i,n.x*r,n.y*r,n.z*r);heat[i*3]=1;heat[i*3+1]=heat[i*3+2]=k;}
    g.setAttribute('color',new THREE.BufferAttribute(heat,3));g.computeVertexNormals();
    var pt=wlPlanetTex(512,256,function(x,y,c){var h=wlTexAt(x*0.5,y*0.5,0),k=wlTexAt(x*0.5+h*24,y*0.75+h*18,1),e=Math.max(0,1-k*4.2)*(0.4+h);c[0]=Math.min(255,34+40*h+300*e*e);c[1]=Math.min(255,18+22*h+130*e*e*e);c[2]=Math.min(255,26+22*h+30*e*e*e);});
    var pm0=new THREE.MeshLambertMaterial({map:pt,emissive:0xffffff,emissiveMap:pt,emissiveIntensity:0.75,vertexColors:false,fog:false});
    pm0.onBeforeCompile=function(sh){sh.vertexShader='attribute vec3 color;varying float vHe;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHe=color.g;');sh.fragmentShader='varying float vHe;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vHe*vec3(1.1,.28,.04)*(.45+2.*totalEmissiveRadiance.r);');};
    P.add(new THREE.Mesh(g,pm0),wlAir(70,0xff5a2a));
    var ch=new THREE.InstancedMesh(wlBeltShapes(2)[1],new THREE.MeshLambertMaterial({color:0x5a3034,emissive:0x3a0c04,fog:false}),26),o2=new THREE.Object3D(),R=wlSeed(55),q=new THREE.Vector3();
    for(i=0;i<26;i++){q.copy(hit).multiplyScalar(58+R()*62);q.x+=(R()-0.5)*(30+i*2);q.y+=(R()-0.5)*(30+i*2);q.z+=(R()-0.5)*30;o2.position.copy(q);o2.rotation.set(R()*6,R()*6,R()*6);o2.scale.setScalar(1.5+R()*R()*10);o2.updateMatrix();ch.setMatrixAt(i,o2.matrix);}
    ch.frustumCulled=false;P.add(ch);
    var gl=mkGlow(0xff6a20,120,0.55);gl.position.copy(hit).multiplyScalar(48);P.add(gl);
  }
}
/* called when a level loads: dress the world for sector 0, 1 or 2. Asking for the same sector again costs nothing. */
function applySector(sec){
  sec=sec===1||sec===2?sec:0;if(sec===wlSec)return;wlSec=sec;
  var q=WLS[sec],i,k,cc=new THREE.Color(),b=q.belt,r=q.rock,im,rl;
  scene.background.setHex(q.bg);scene.fog.color.setHex(q.fog[0]);scene.fog.near=q.fog[1];scene.fog.far=q.fog[2];
  sun.color.setHex(q.sun[0]);sun.intensity=q.sun[1];rim.color.setHex(q.rim[0]);rim.intensity=q.rim[1];wlHemi.color.setHex(q.hemi[0]);wlHemi.groundColor.setHex(q.hemi[1]);wlHemi.intensity=q.hemi[2];
  var had=!!wlDome.material.map;wlDome.material.map=wlPaintSky(sec);wlDome.material.color.setHex(q.dome);if(!had)wlDome.material.needsUpdate=true;
  wlSkyThings(sec);for(i=0;i<3;i++)if(wlSkyG[i])wlSkyG[i].visible=i===sec;
  wlDust=q.dust;
  var bg=wlBeltShapes(sec);
  for(k=0;k<2;k++){im=wlBelt[k];im.geometry=bg[k];rl=im.userData.rl;for(i=0;i<im.count;i++)im.setColorAt(i,cc.setHSL((b[0]+rl[i*3]*b[1])%1,b[2]*(0.5+rl[i*3+1]),b[4]+rl[i*3+2]*b[5]));im.instanceColor.needsUpdate=true;}
  if(sec===2&&!wlWreck)wlWreck=wlWrecks();if(wlWreck)wlWreck.visible=sec===2;
  var im0=inc[0].m.material;if(!im0.userData.wl){wlRockPatch(im0,0.36);im0.needsUpdate=true;}
  [rock.material,wlBeltM,wlStone,im0].forEach(function(m){wlRockSet(m,r[0],r[1],r[2],r[3],r[4],r[5]);});
  rock.material.roughness=sec===1?0.42:0.95;
  debrisM.material.color.setHex(q.bits);wlStone.color.setHex(q.stone);im0.color.setHex(q.inc);
  wlGemTint(q);
}

