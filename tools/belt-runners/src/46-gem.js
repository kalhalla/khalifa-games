/* ---------- entities ---------- */
var D={pos:V(0,-7),vel:V(0,0),r:1.7,m:20,ang:0.4,av:0,fall:0,falling:false,mesh:null};
(function(){
  var g=new THREE.LatheGeometry([[0.001,-1.0],[0.55,-0.42],[1,0.12],[0.98,0.22],[0.6,0.62],[0.001,0.66]].map(function(q){return new THREE.Vector2(q[0]*1.7,q[1]*1.7);}),8).toNonIndexed();g.computeVertexNormals();
  var m=new THREE.MeshStandardMaterial({color:0x0a6fae,emissive:0x022a4a,flatShading:true,metalness:0.55,roughness:0.08,envMap:ENV,envMapIntensity:1.7});
  /* edges glow and the middle stays deep, so it looks solid and lit from inside */
  m.onBeforeCompile=function(sh){sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.2);gl_FragColor.rgb+=vec3(.2,.7,1.)*fr*.5;');};
  D.mesh=new THREE.Mesh(g,m);D.mesh.rotation.order='YXZ';
  var ed=new THREE.LineSegments(new THREE.EdgesGeometry(g,12),new THREE.LineBasicMaterial({color:0xbdf4ff,transparent:true,opacity:0.5}));ed.raycast=function(){};D.mesh.add(ed);
})();
D.mesh.castShadow=true;D.mesh.receiveShadow=true;
var dLight=new THREE.PointLight(0x6fe7ff,1.3,15,2);D.mesh.add(dLight);
var dGlow=mkGlow(0x4fd0ff,9,0.3);D.mesh.add(dGlow);
W.add(D.mesh);

function polar(th){return V(6.7*Math.sin(th),-6.7*Math.cos(th));}
/* crust round the buried stone, a dark socket it leaves behind, a glowing crack for each seam, and a dial that fills as you drill */
var crust=new THREE.Group(),socket=null,cracks=[],dials=[];W.add(crust);
function dialGeo(r0,r1){var g=new THREE.RingGeometry(r0,r1,40,1,Math.PI/2,-Math.PI*2);return g;}
(function(){
  for(var k=0;k<4;k++){
    var c=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffc83a,toneMapped:false,fog:false}));c.visible=false;W.add(c);
    c.add(new THREE.Object3D());cracks.push(c);
    var g=mkGlow(0xffb030,3.4,0.6);W.add(g);
    var mk=function(col,op,r0,r1){var m=new THREE.Mesh(dialGeo(r0,r1),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));m.renderOrder=18;m.visible=false;scene.add(m);return m;};
    dials.push({bg:mk(0x1a1206,0.55,0.62,1.0),fg:mk(0xffd54a,1,0.68,0.94),gl:g});
  }
})();
function buildCrust(){
  var i,k,o,mat=rock.material,a,R;
  while(crust.children.length){o=crust.children[0];crust.remove(o);o.geometry.dispose();}
  var stone=crust.userData.m||(crust.userData.m=new THREE.MeshStandardMaterial({color:0x7d6656,flatShading:true,roughness:0.95}));
  /* a broken collar of rock, hugging the diamond where it enters the asteroid */
  for(i=0;i<13;i++){
    a=i/13*Math.PI*2+rnd()*0.2;R=D.r*0.93;var sz=0.24+rnd()*0.2+D.r*0.07,px=Math.cos(a)*R,py=0.95+Math.sin(a)*R*0.9;
    o=new THREE.Mesh(new THREE.DodecahedronGeometry(sz,0),stone);
    o.position.set(px,py,-Math.sqrt(Math.max(4,RR*RR-px*px-py*py*2.4))-0.05);
    o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.set(1,0.8+rnd()*0.4,0.9+rnd()*0.5);o.castShadow=o.receiveShadow=true;crust.add(o);
  }
  if(!socket){socket=new THREE.Mesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshStandardMaterial({color:0x17110f,flatShading:true,roughness:1}));W.add(socket);}
  socket.scale.set(D.r*1.02,D.r*0.95,0.7);socket.visible=true;
  for(k=0;k<4;k++){
    var q=SEAM[k],c=cracks[k];c.visible=!!q;if(!q)continue;
    /* a jagged ribbon over the rim, from the seam towards the diamond */
    var P=[],n=7,sg=q.a<0?-1:1,a1=sg*Math.max(0.12,Math.abs(q.a)-0.42);
    for(i=0;i<n;i++){var u=i/(n-1),aa=q.a+(a1-q.a)*u,y=0.5+1.5*u+(i%2?0.28:-0.22),rr=RR*1.045*Math.sqrt(Math.max(0.2,1-y*y/(RR*RR*0.384)));P.push(new THREE.Vector3(rr*Math.sin(aa),y,-rr*Math.cos(aa)));}
    P.unshift(new THREE.Vector3(q.x*1.03,-0.7,q.z*1.03));
    c.geometry.dispose();c.geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P,false,'catmullrom',0.05),22,0.11,4,false);
  }
}
function syncDrill(dt){
  var k,i,on=D.lock&&state!=='won';crust.visible=!!D.lock;
  if(D.lock)socket.position.set(0,0.9,-(RR-0.25));
  else{/* the socket stays with the asteroid as it turns away */var sa=socket.userData.a=(socket.userData.a||0)-dt*0.06;socket.position.set((RR-0.35)*Math.sin(sa),0.9,-(RR-0.35)*Math.cos(sa));socket.rotation.y=-sa;}
  if(D.lock){socket.userData.a=0;socket.rotation.y=0;}
  for(k=0;k<4;k++){
    var q=SEAM[k],c=cracks[k],d=dials[k],live=on&&q&&q.pr<1;
    c.visible=!!(on&&q);d.bg.visible=d.fg.visible=!!live;d.gl.visible=!!live;if(!q)continue;
    q.hot*=Math.exp(-4*dt);for(i=0;i<players.length;i++)if(players[i].drill===k)q.hot=1;
    var pu=0.75+0.25*Math.sin(camClock*4+k);
    if(q.pr>=1)c.material.color.setRGB(0.35,0.12,0.04);else c.material.color.setRGB(1,0.55*pu+0.4*q.hot,0.1+0.75*q.hot);
    if(!live)continue;
    d.gl.position.set(q.x*1.06,0.9,q.z*1.06);d.gl.material.opacity=0.35*pu+0.5*q.hot;d.gl.scale.setScalar(3+q.pr*2+q.hot);
    d.bg.position.set(q.x*1.14,1.0,q.z*1.14);W.localToWorld(d.bg.position);d.bg.quaternion.copy(cam.quaternion);
    d.bg.scale.setScalar(Math.max(0.5,cam.position.distanceTo(d.bg.position)/22)*(1+0.08*q.hot*Math.sin(camClock*40)));
    d.fg.position.copy(d.bg.position);d.fg.quaternion.copy(d.bg.quaternion);d.fg.scale.copy(d.bg.scale);
    d.fg.geometry.setDrawRange(0,Math.max(0,Math.round(q.pr*40))*6);
  }
}
/* the hand drill each astronaut carries until the stone is out */
function mkDrill(color){
  var g=new THREE.Group(),dk=new THREE.MeshStandardMaterial({color:0x2b2f38,flatShading:true,roughness:0.5,metalness:0.4,envMap:ENV}),st=new THREE.MeshStandardMaterial({color:0xb9c0cc,flatShading:true,roughness:0.3,metalness:0.8,envMap:ENV}),cl=new THREE.MeshStandardMaterial({color:color,flatShading:true});
  var b=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.24,0.7,8).rotateX(Math.PI/2),dk),bn=new THREE.Mesh(new THREE.CylinderGeometry(0.27,0.27,0.16,8).rotateX(Math.PI/2),cl),bit=new THREE.Group();bn.position.z=0.2;
  for(var i=0;i<4;i++){var c=new THREE.Mesh(new THREE.ConeGeometry(0.23-i*0.045,0.34,5).rotateX(Math.PI/2),st);c.position.z=0.5+i*0.2;c.rotation.z=i*0.6;c.castShadow=true;bit.add(c);}
  g.add(b,bn,bit);g.userData.bit=bit;g.position.set(0.12,0.95,0.62);b.castShadow=true;return g;
}
function mkFlame(){
  var f=new THREE.Group();
  var g1=new THREE.ConeGeometry(0.26,1.1,10);g1.translate(0,0.55,0);g1.rotateX(Math.PI/2);
  var g2=new THREE.ConeGeometry(0.13,0.7,8);g2.translate(0,0.35,0);g2.rotateX(Math.PI/2);
  var m1=new THREE.MeshBasicMaterial({color:0xff8a2a,transparent:true,opacity:0.75,blending:THREE.AdditiveBlending,depthWrite:false});
  var m2=new THREE.MeshBasicMaterial({color:0xfff2a8,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false});
  f.add(new THREE.Mesh(g1,m1),new THREE.Mesh(g2,m2));
  f.visible=false;W.add(f);return f;
}
/* ropes are tubes with thickness and shading: sixteen rings of five points, rebuilt each frame */
var RSEG=16,RSID=5,ropeMat=new THREE.MeshStandardMaterial({color:0xffb520,emissive:0x5a3500,roughness:0.6});
function mkRope(){
  var g=new THREE.BufferGeometry(),n=RSEG*RSID,ix=[],i,j;
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));
  for(i=0;i<RSEG-1;i++)for(j=0;j<RSID;j++){var a=i*RSID+j,b=i*RSID+(j+1)%RSID;ix.push(a,a+RSID,b,b,a+RSID,b+RSID);}
  g.setIndex(ix);var m=new THREE.Mesh(g,ropeMat);m.frustumCulled=false;m.castShadow=true;m.visible=false;m.userData.pts=new Float32Array(RSEG*3);return m;
}
function skinRope(m,rad){
  var q=m.userData.pts,P=m.geometry.attributes.position.array,N=m.geometry.attributes.normal.array,i,j,k=0;
  for(i=0;i<RSEG;i++){
    var a=Math.max(0,i-1)*3,b=Math.min(RSEG-1,i+1)*3,tx=q[b]-q[a],ty=q[b+1]-q[a+1],tz=q[b+2]-q[a+2],l=Math.hypot(tx,ty,tz)||1;tx/=l;ty/=l;tz/=l;
    var h=Math.hypot(tx,tz),sx=h>1e-3?-tz/h:1,sz=h>1e-3?tx/h:0,ux=ty*sz,uy=tz*sx-tx*sz,uz=-ty*sx;
    for(j=0;j<RSID;j++,k+=3){var c=Math.cos(j/RSID*6.2832),s=Math.sin(j/RSID*6.2832),nx=sx*c+ux*s,ny=uy*s,nz=sz*c+uz*s;
      N[k]=nx;N[k+1]=ny;N[k+2]=nz;P[k]=q[i*3]+nx*rad;P[k+1]=q[i*3+1]+ny*rad;P[k+2]=q[i*3+2]+nz*rad;}
  }
  m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.normal.needsUpdate=true;
}
function mkPlayer(color,th,human){
  var g=new THREE.Group(),fb=new THREE.Group();
  var body=new THREE.Mesh(new THREE.CylinderGeometry(0.32,0.42,0.7,10),new THREE.MeshStandardMaterial({color:color,flatShading:true}));
  body.position.y=0.55;
  var head=new THREE.Mesh(new THREE.SphereGeometry(0.52,14,10),new THREE.MeshStandardMaterial({color:0xf2f4ff,flatShading:true}));
  head.position.y=1.2;
  var visor=new THREE.Mesh(new THREE.SphereGeometry(0.34,12,8),new THREE.MeshStandardMaterial({color:0x14213d,emissive:0x1b2a55}));
  visor.position.set(0,1.22,0.24);
  fb.add(body,head,visor);g.add(fb);W.add(g);
  var dr=mkDrill(color);g.add(dr);
  var line=mkRope();W.add(line);
  var tip=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.6,8).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0xffd54a,emissive:0x6a4a00,flatShading:true}));tip.visible=false;W.add(tip);
  var sp=polar(th);
  return {pos:V(sp.x,sp.z),vel:V(0,0),r:0.6,m:1,g:g,fb:fb,color:color,flame:mkFlame(),mixer:null,idle:null,run:null,runW:0,thrusting:false,human:human,rope:null,line:line,tip:tip,sp:sp,
          respawn:0,distract:0,dd:V(0,0),slot:1,face:V(0,1),input:V(0,0),fireCd:0,flash:0,fx:0,fz:0,rid:0,remote:false,netIn:{x:0,z:0,at:0},flail:0,limbs:null,dr:dr,drill:-1,sk:-1,nat:0,nx:0,nz:0,nvx:0,nvz:0};
}
var players=[
  mkPlayer(0xff7a3d,-0.6,true),
  mkPlayer(0x4cc9f0,0.6,false),
  mkPlayer(0x7bd88f,-1.2,false)
];
players[1].slot=1;players[2].slot=-1;

/* ---------- astronaut model: per-player colour, jetpack, animation ---------- */
var astro=null,MODEL_H=3.63,TARGET_H=2.15;
function makeJetpack(color){
  var j=new THREE.Group();
  var grey=new THREE.MeshStandardMaterial({color:0x5a6270,flatShading:true,roughness:0.6});
  var tank=new THREE.MeshStandardMaterial({color:0xd5d9e2,flatShading:true,roughness:0.4,metalness:0.2});
  var dark=new THREE.MeshStandardMaterial({color:0x2b2f38,flatShading:true});
  var glow=new THREE.MeshStandardMaterial({color:color,emissive:color,emissiveIntensity:0.6,flatShading:true});
  var plate=new THREE.Mesh(new THREE.BoxGeometry(0.34,0.95,0.86),grey);j.add(plate);
  for(var sgn=-1;sgn<=1;sgn+=2){
    var t=new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,1.05,12),tank);t.position.set(-0.17,0.02,sgn*0.3);j.add(t);
    var band=new THREE.Mesh(new THREE.CylinderGeometry(0.21,0.21,0.14,12),glow);band.position.set(-0.17,0.3,sgn*0.3);j.add(band);
    var cap=new THREE.Mesh(new THREE.SphereGeometry(0.2,12,8,0,Math.PI*2,0,Math.PI/2),tank);cap.position.set(-0.17,0.54,sgn*0.3);j.add(cap);
    var noz=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.17,0.24,10),dark);noz.position.set(-0.17,-0.62,sgn*0.3);j.add(noz);
  }
  return j;
}
function buildRig(color){
  var m=THREE.SkeletonUtils.clone(astro.scene);
  m.traverse(function(o){
    if(o.isMesh){
      o.material=o.material.clone();o.material.color.set(color).convertSRGBToLinear();
      o.material.roughness=0.5;o.material.metalness=0.1;o.material.envMap=ENV;o.material.envMapIntensity=0.35;o.material.emissive.set(color);o.material.emissiveIntensity=0.30;o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
    }
  });
  m.updateMatrixWorld(true);
  var bone=null;m.traverse(function(o){if(o.isBone&&o.name==='Spine2')bone=o;});
  if(bone){
    var jet=makeJetpack(color);
    var L=new THREE.Matrix4().copy(bone.matrixWorld).invert().multiply(new THREE.Matrix4().makeTranslation(-0.5,2.2,0));
    L.decompose(jet.position,jet.quaternion,jet.scale);
    bone.add(jet);
  }
  /* limbs that flail while the astronaut drifts about: there is nothing to run on in space */
  var limbs=[];
  ['LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg'].forEach(function(n,k){
    var b=null;m.traverse(function(o){if(o.isBone&&o.name===n)b=o;});
    if(b)limbs.push({b:b,rest:b.quaternion.clone(),k:k,driven:false});
  });
  var rig=new THREE.Group();rig.add(m);
  rig.scale.setScalar(TARGET_H/MODEL_H);rig.rotation.y=-Math.PI/2;
  var mixer=new THREE.AnimationMixer(m);
  var ci=THREE.AnimationClip.findByName(astro.animations,'Idle_Breath'),cr=THREE.AnimationClip.findByName(astro.animations,'Run_Loop');
  var ai=ci?mixer.clipAction(ci):null,ar=cr?mixer.clipAction(cr):null;
  if(ai){ai.play();ai.setEffectiveWeight(1);}
  if(ar){ar.play();ar.setEffectiveWeight(0);}
  if(ai)limbs.forEach(function(l){l.driven=ai.getClip().tracks.some(function(tr){return tr.name.indexOf(l.b.name+'.')===0;});});
  return {rig:rig,mixer:mixer,idle:ai,run:ar,limbs:limbs};
}
(function(){
  if(!THREE.GLTFLoader||!THREE.SkeletonUtils)return;
  try{
    new THREE.GLTFLoader().load('astro.glb',function(gltf){
      astro=gltf;
      /* the model is one white mesh: colour the suit by tint, and paint the visor dark */
      gltf.scene.traverse(function(o){
        if(!o.isSkinnedMesh)return;
        var g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,c=new Float32Array(pa.count*3);
        for(var i=0;i<pa.count;i++){
          var vis=pa.getY(i)>2.75&&pa.getX(i)>0.12&&na.getX(i)>0.35;
          c[i*3]=vis?0.07:1;c[i*3+1]=vis?0.1:1;c[i*3+2]=vis?0.17:1;
        }
        g.setAttribute('color',new THREE.BufferAttribute(c,3));
        if(g.attributes.color_1)g.deleteAttribute('color_1');
        o.material.vertexColors=true;
      });
      for(var i=0;i<players.length;i++){
        var p=players[i],r=buildRig(p.color);
        p.g.add(r.rig);p.fb.visible=false;p.mixer=r.mixer;p.idle=r.idle;p.run=r.run;p.limbs=r.limbs;
      }
    },undefined,function(){/* keep the simple stand-in astronauts */});
  }catch(_){}
})();

