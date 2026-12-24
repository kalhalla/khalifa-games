/* ---------- entities ---------- */
var D={pos:V(0,-7),vel:V(0,0),r:1.7,m:20,ang:0.4,av:0,fall:0,falling:false,mesh:null};
/* A brilliant cut. The surface is about a hundred real facets; the inside is traced in the shader: each pixel's ray bends into the stone,
   bounces twice off the seventeen main planes and picks up light where it leaves. That is what makes it deep, and it costs no extra pass. */
var wlGem={u:null,star:null,edge:null};
(function(){
  var v=[],p=function(r,a,y){a*=Math.PI/8;return [r*Math.cos(a)*1.7,y*1.7,r*Math.sin(a)*1.7];},t=function(a,b,c){v.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);},k,cu=[0,-0.98*1.7,0],top=[0,0.48*1.7,0];
  for(k=0;k<8;k++){
    var a=k*2,T0=p(0.55,a,0.48),T1=p(0.55,a+2,0.48),S0=p(0.8,a+1,0.27),Sm=p(0.8,a-1,0.27),G0=p(1,a,0.04),G1=p(1,a+1,0.04),G2=p(1,a+2,0.04),H0=p(1,a,-0.04),H1=p(1,a+1,-0.04),H2=p(1,a+2,-0.04),P0=p(0.36,a+1,-0.67),Pm=p(0.36,a-1,-0.67);
    t(top,T1,T0);t(T0,T1,S0);t(T0,S0,G0);t(T0,G0,Sm);t(S0,G1,G0);t(S0,G2,G1);
    t(G0,G1,H0);t(G1,H1,H0);t(G1,G2,H1);t(G2,H2,H1);t(P0,H0,H1);t(P0,H1,H2);t(cu,Pm,H0);t(cu,H0,P0);
  }
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();
  var pl=[new THREE.Vector4(0,1,0,0.48*1.7)];
  for(k=0;k<8;k++){var c=Math.cos(k*Math.PI/4),s=Math.sin(k*Math.PI/4);pl.push(new THREE.Vector4(0.699*c,0.715,0.699*s,0.7276*1.7),new THREE.Vector4(0.685*c,-0.729,0.685*s,0.714*1.7));}
  var u=wlGem.u={pl:{value:pl},cD:{value:new THREE.Color()},cM:{value:new THREE.Color()},cL:{value:new THREE.Color()}};
  var m=new THREE.ShaderMaterial({uniforms:u,toneMapped:false,
    vertexShader:'varying vec3 P;varying vec3 I;varying vec3 N;void main(){P=position;N=normal;vec4 w=modelMatrix*vec4(position,1.);I=(w.xyz-cameraPosition)*mat3(modelMatrix);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:[
    'varying vec3 P;varying vec3 I;varying vec3 N;uniform vec4 pl[17];uniform vec3 cD,cM,cL;uniform mat4 modelMatrix;',
    'float sky(vec3 d){return .5+.5*d.y;}',
    'float lamp(vec3 d,float k){return pow(max(dot(d,vec3(.52,.76,.39)),0.),k)+.8*pow(max(dot(d,vec3(-.70,.45,.55)),0.),k)+.7*pow(max(dot(d,vec3(.1,.62,-.78)),0.),k)+.6*pow(max(dot(d,vec3(-.35,-.6,.72)),0.),k)+.5*pow(max(dot(d,vec3(.8,-.45,-.4)),0.),k);}',
    'void main(){vec3 n=normalize(N),i=normalize(I),r=refract(i,n,.44),p=P;mat3 M=mat3(modelMatrix);float path=0.,fac=0.;',
    ' for(int b=0;b<2;b++){float tm=9.;vec3 hn=n;for(int k=0;k<17;k++){float q=dot(r,pl[k].xyz);if(q>1e-3){float t=(pl[k].w-dot(p,pl[k].xyz))/q;if(t<tm){tm=max(t,0.);hn=pl[k].xyz;}}}p+=r*tm;path+=tm;r=reflect(r,hn);fac+=(b==0?.6:.4)*(.5+.5*sin(dot(hn,vec3(13.,7.,17.))));}',
    ' vec3 e=normalize(M*r),R=normalize(M*reflect(i,n));float fr=.05+.95*pow(1.-max(dot(-i,n),0.),4.);',
    ' float s=sky(e),l=lamp(e,7.),d=exp(-path*.16);',
    ' vec3 c=mix(cD,cM,clamp(.10+s*.45+fac*.55*d+l*.35,0.,1.));',
    ' c+=cL*(l*l*.55*d+lamp(e,60.)*1.1);',
    ' c+=cM*fr*(.35+.5*sky(R))+cL*(lamp(R,26.)*.35+lamp(R,140.)*1.3);',
    ' c+=cM*.10*max(n.y,0.);gl_FragColor=vec4(c,1.);}'].join('\n')});
  m.fragmentShader=m.fragmentShader;
  D.mesh=new THREE.Mesh(g,m);D.mesh.rotation.order='YXZ';
  var ed=wlGem.edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,9),new THREE.LineBasicMaterial({color:0xbdf4ff,transparent:true,opacity:0.32,toneMapped:false,fog:false}));ed.raycast=function(){};D.mesh.add(ed);
  /* one crisp four-pointed glint that hops from corner to corner */
  var cv=document.createElement('canvas');cv.width=cv.height=64;var cx=cv.getContext('2d'),im=cx.createImageData(64,64),x,y;
  for(y=0;y<64;y++)for(x=0;x<64;x++){var dx=Math.abs(x-31.5)/32,dy=Math.abs(y-31.5)/32,q=Math.min(1,0.010/(dx*dy+0.006)*Math.pow(Math.max(0,1-Math.max(dx,dy)),2)*0.8+Math.exp(-(dx*dx+dy*dy)*60));im.data[(y*64+x)*4]=im.data[(y*64+x)*4+1]=im.data[(y*64+x)*4+2]=255*q;im.data[(y*64+x)*4+3]=255;}
  cx.putImageData(im,0,0);
  var st=wlGem.star=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}));st.raycast=function(){};D.mesh.add(st);
})();
D.mesh.castShadow=true;
var dLight=new THREE.PointLight(0x6fe7ff,1.5,15,2);D.mesh.add(dLight);
var dGlow=mkGlow(0x4fd0ff,9,0.3);D.mesh.add(dGlow);
W.add(D.mesh);
function wlGemSync(){
  var T=camClock*0.8,k=Math.floor(T),f=T-k,s=Math.sin(Math.PI*Math.min(1,f*1.6)),a=(k*5%16)*Math.PI/8,st=wlGem.star,r=k%3===0?0.94:1.72,y=k%3===0?0.83:0.06;
  st.position.set(r*Math.cos(a),y,r*Math.sin(a));st.material.opacity=s;st.scale.setScalar(0.3+2.1*s*s);st.material.rotation=0.25*f;
  /* keep it in front of the facet it sits on */
  st.position.multiplyScalar(1.05);
}
/* one place decides what colour the prize and the seams are */
var wlSeam=[1,0.6,0.1],wlSeamHot=[1,0.95,0.7];
function wlGemTint(q){
  var u=wlGem.u;u.cD.value.setHex(q.gem[0]);u.cM.value.setHex(q.gem[1]);u.cL.value.setHex(q.gem[2]);
  wlGem.edge.material.color.setHex(q.gem[2]);dLight.color.setHex(q.gem[1]);dGlow.material.color.setHex(q.gem[1]);if(socket)socket.material.color.setHex(q.gem[1]);
  wlSeam=q.seam;wlSeamHot=q.seamHot;
  for(var k=0;k<dials.length;k++){dials[k].bg.material.color.setRGB(wlSeam[0],wlSeam[1],wlSeam[2]);dials[k].fg.material.color.setRGB(0.5*wlSeam[0]+0.5*wlSeamHot[0],0.5*wlSeam[1]+0.5*wlSeamHot[1],0.5*wlSeam[2]+0.5*wlSeamHot[2]);dials[k].gl.material.color.setRGB(wlSeam[0],wlSeam[1],wlSeam[2]);}
}

function polar(th){return V(6.7*Math.sin(th),-6.7*Math.cos(th));}
/* crust round the buried stone, splinters of diamond in the bowl it leaves behind, a glowing crack for each seam, and a dial that fills as you drill */
var crust=new THREE.Group(),socket=null,cracks=[],dials=[];W.add(crust);
function dialGeo(r0,r1){var g=new THREE.RingGeometry(r0,r1,40,1,Math.PI/2,-Math.PI*2);return g;}
(function(){
  for(var k=0;k<4;k++){
    var c=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0xffc83a,toneMapped:false,fog:false}));c.visible=false;W.add(c);
    c.add(new THREE.Object3D());cracks.push(c);
    var g=mkGlow(0xffb030,3.4,0.6);W.add(g);
    var mk=function(col,op,geo,vc){var m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,vertexColors:!!vc,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));m.renderOrder=18;m.visible=false;scene.add(m);return m;};
    /* a dark dish with a bright rim, so an untouched seam is as easy to spot as a half-drilled one */
    dials.push({bg:mk(0xffa030,0.8,wlMerge([{g:dialGeo(0.62,1.0),c:0x1c1c1c},{g:dialGeo(1.0,1.12),c:0xffffff},{g:dialGeo(0.55,0.62),c:0xffffff}]),1),fg:mk(0xffd54a,1,dialGeo(0.64,0.98)),gl:g});
    dials[k].fg.renderOrder=19;
  }
})();
function buildCrust(){
  var i,k,o,a,R,q=[],g,sec=wlSec<0?0:wlSec;
  while(crust.children.length){o=crust.children[0];crust.remove(o);o.geometry.dispose();}
  /* the rock itself: turned to a new side for each level, with a bowl the size of this diamond */
  rock.rotation.set(0,0,0);wlShape(sec,(playLv*1.9)%6.2832,D.r);
  /* a broken collar of rock, hugging the diamond where it enters the asteroid. One draw call. */
  for(i=0;i<15;i++){
    a=i/15*Math.PI*2+rnd()*0.2;R=D.r*1.0;var sz=0.22+rnd()*0.2+D.r*0.08,px=Math.cos(a)*R,py=0.95+Math.sin(a)*R*0.9;
    if(sec===1)g=wlCrystal(sz*0.8,sz*3.2);else{g=new THREE.IcosahedronGeometry(sz*1.05,1);lump(g,0.2,i*1.3);}
    q.push({g:g,m:sec===1?wlMat(px*0.93,py-(py-0.95)*0.07,-Math.sqrt(Math.max(4,RR*RR-px*px-py*py*2.4))+0.35,-Math.PI/2+Math.sin(a)*0.5+(rnd()-0.5)*0.4,0,-Math.cos(a)*0.6+(rnd()-0.5)*0.3,1,1,1)
      :wlMat(px,py,-Math.sqrt(Math.max(4,RR*RR-px*px-py*py*2.4))-0.02,rnd()*6,rnd()*6,rnd()*6,1,0.8+rnd()*0.4,0.9+rnd()*0.5)});
  }
  o=new THREE.Mesh(wlMerge(q),wlStone);o.castShadow=o.receiveShadow=true;crust.add(o);
  /* the bowl keeps a few splinters, still shining */
  if(!socket){
    q=[];var S=wlSeed(31);for(i=0;i<11;i++){var u=0.25+S()*0.62,b=S()*6.283,x=Math.sin(u*1.35)*Math.cos(b),y=Math.sin(u*1.35)*Math.sin(b),z=Math.cos(u*1.35);
      wlObj.position.set(x*1.09,y*1.09,z*1.09);wlObj.scale.set(1,1,1);wlObj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-x+(S()-0.5)*0.6,-y+(S()-0.5)*0.6,-z).normalize());wlObj.updateMatrix();
      q.push({g:wlCrystal(0.06+S()*0.06,0.24+S()*0.36),m:wlObj.matrix.clone()});}
    socket=new THREE.Mesh(wlMerge(q),new THREE.MeshStandardMaterial({color:WLS[sec].gem[1],emissive:0xffffff,emissiveIntensity:0,flatShading:true,roughness:0.15,metalness:0.3,envMap:ENV,envMapIntensity:1.2}));rock.add(socket);
  }
  socket.material.color.setHex(WLS[sec].gem[1]);socket.material.emissive.setHex(WLS[sec].gem[1]);socket.material.emissiveIntensity=0.45;
  socket.position.set(0,0.95/0.62,-(RR+D.r*0.3));socket.scale.set(D.r,D.r/0.62,D.r);
  for(k=0;k<4;k++){
    var s=SEAM[k],c=cracks[k];c.visible=!!s;if(!s)continue;
    /* a jagged crack over the rim, from the seam towards the diamond, with two short forks */
    var P=[[s.a,-1.0]],n=7,sg=s.a<0?-1:1,a1=sg*Math.max(0.12,Math.abs(s.a)-0.42);
    for(i=0;i<n;i++){var u1=i/(n-1);P.push([s.a+(a1-s.a)*u1,0.4+1.5*u1+(i%2?0.28:-0.22)]);}
    c.geometry.dispose();c.geometry=wlMerge([{g:wlCrack(P,0.15)},{g:wlCrack([[s.a,0.35],[s.a+sg*0.13,0.75],[s.a+sg*0.16,1.2],[s.a+sg*0.27,1.45]],0.09)},{g:wlCrack([[s.a,0],[s.a+sg*0.12,-0.3],[s.a+sg*0.17,-0.9]],0.09)}]);
    c.material.side=THREE.DoubleSide;
  }
}
function syncDrill(dt){
  var k,i,on=D.lock&&state!=='won';crust.visible=!!D.lock;
  if(socket)socket.visible=!D.lock;
  wlGemSync();wlShipSync(dt);
  for(k=0;k<4;k++){
    var q=SEAM[k],c=cracks[k],d=dials[k],live=on&&q&&q.pr<1;
    c.visible=!!(on&&q);d.bg.visible=d.fg.visible=!!live;d.gl.visible=!!live;if(!q)continue;
    q.hot*=Math.exp(-4*dt);for(i=0;i<players.length;i++)if(players[i].drill===k)q.hot=1;
    var pu=0.8+0.2*Math.sin(camClock*4+k),A=wlSeam,B=wlSeamHot,h=q.hot*0.55;
    if(q.pr>=1)c.material.color.setRGB(A[0]*0.3,A[1]*0.2,A[2]*0.25);else c.material.color.setRGB((A[0]+(B[0]-A[0])*h)*(pu+0.3*h),(A[1]+(B[1]-A[1])*h)*(pu+0.3*h),(A[2]+(B[2]-A[2])*h)*(pu+0.3*h));
    if(!live)continue;
    d.gl.position.set(q.x*1.06,0.9,q.z*1.06);d.gl.material.opacity=0.5*pu+0.4*h;d.gl.scale.setScalar(3.4+q.pr*2+h);
    d.bg.position.set(q.x*1.14,1.0,q.z*1.14);W.localToWorld(d.bg.position);d.bg.quaternion.copy(cam.quaternion);
    d.bg.scale.setScalar(Math.max(0.5,cam.position.distanceTo(d.bg.position)/22)*(1+0.08*h*Math.sin(camClock*40)+(q.pr===0?0.07*Math.sin(camClock*4+k):0)));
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

