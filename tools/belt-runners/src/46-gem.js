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
    /* the same ray for red and blue, bent a hair apart: that is the fire */
    ' vec3 e2=normalize(e+.055*R),e3=normalize(e-.055*R);',
    ' float s=sky(e),l=lamp(e,6.),d=exp(-path*.10);vec3 sp=vec3(lamp(e2,34.),lamp(e,34.),lamp(e3,34.));',
    ' float br=clamp(s*.36+fac*.66*d+l*.45-.10,0.,1.);br*=br*(3.-2.*br);',
    ' vec3 c=mix(cD*.30,cD,smoothstep(0.,.42,br));c=mix(c,cM,smoothstep(.34,.82,br));c=mix(c,cL,smoothstep(.82,1.,br)*.75);',
    ' c+=sp*cL*1.15*(.35+.65*d);',
    ' c+=cM*fr*(.25+.55*sky(R))+cL*(lamp(R,24.)*.32+lamp(R,160.)*1.8);',
    ' gl_FragColor=vec4(c,1.);}'].join('\n')});
  m.fragmentShader=m.fragmentShader;
  D.mesh=new THREE.Mesh(g,m);D.mesh.rotation.order='YXZ';
  var ed=wlGem.edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,9),new THREE.LineBasicMaterial({color:0xbdf4ff,transparent:true,opacity:0.16,toneMapped:false,fog:false}));ed.raycast=function(){};D.mesh.add(ed);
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
  for(var k=0;k<6;k++){
    var c=new THREE.Mesh(new THREE.BufferGeometry(),wlCrackMat());c.visible=false;W.add(c);
    c.add(new THREE.Object3D());cracks.push(c);
    var g=mkGlow(0xffb030,3.4,0.6);W.add(g);
    var mk=function(col,op,geo,vc){var m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,vertexColors:!!vc,transparent:true,opacity:op,side:THREE.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,fog:false}));m.renderOrder=18;m.visible=false;scene.add(m);return m;};
    /* a dark dish with a bright rim, so an untouched seam is as easy to spot as a half-drilled one */
    dials.push({bg:mk(0xffa030,0.8,wlMerge([{g:dialGeo(0.88,1.08),c:0x181818},{g:dialGeo(1.08,1.115),c:0xffffff}]),1),fg:mk(0xffd54a,1,dialGeo(0.90,1.06)),gl:g});
    dials[k].fg.renderOrder=19;
  }
})();
function buildCrust(){
  var i,k,o,a,R,q=[],g,sec=wlSec<0?0:wlSec;
  while(crust.children.length){o=crust.children[0];crust.remove(o);o.geometry.dispose();}
  /* the rock itself: turned to a new side for each level, with a bowl the size of this diamond */
  rock.rotation.set(0,0,0);wlShape(sec,(playLv*1.9)%6.2832,D.r);
  /* a broken collar of rock, hugging the diamond where it enters the asteroid. One draw call. */
  /* slabs heaved up as if the stone had burst through: three sizes, leaning outwards, sunk well into the ground */
  var cr=wlSeed(501+playLv*7),n=sec===1?16:19,vo=new THREE.Vector3(),vu=new THREE.Vector3(),vs=new THREE.Vector3(),vm=new THREE.Matrix4();
  for(i=0;i<n;i++){
    a=(i+0.7*(cr()-0.5))/n*Math.PI*2;var big=[1.25,0.62,0.9,0.42,0.75][i%5]*(0.85+cr()*0.35),sz=(0.34+D.r*0.13)*big;R=D.r*(0.98+0.10*(1-big)+cr()*0.10);
    var px=Math.cos(a)*R,py=0.95+Math.sin(a)*R*0.9,pz=-Math.sqrt(Math.max(4,RR*RR-px*px-py*py*2.4));
    g=sec===1?wlCrystal(sz*0.55,sz*2.5):wlChunk(i%7+60,2,6,0.08).scale(sz*0.62,sz*1.45,sz*1.0);
    /* up is out of the ground and away from the gem; the flat side faces the gem */
    vu.set(Math.cos(a)*(0.45+cr()*0.35),Math.sin(a)*(0.45+cr()*0.35),-1).normalize();vo.set(-Math.sin(a),Math.cos(a),0);vs.crossVectors(vu,vo).normalize();vo.crossVectors(vs,vu);
    vm.makeBasis(vs,vu,vo);vm.setPosition(px,py,pz+(sec===1?0.35:0.10)*sz+0.12);
    q.push({g:g,c:big<0.6?0xb8b8b8:0xffffff,m:vm.clone()});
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
  for(k=0;k<6;k++){
    var s=SEAM[k],c=cracks[k];c.visible=!!s;if(!s)continue;
    /* a jagged crack over the rim, from the seam towards the diamond, with two short forks */
    var ca=s.site?LV.alt.a:0,P=[[s.a,-1.0]],n=7,sg=s.a<ca?-1:1,a1=s.gold?s.a+0.42:ca+sg*Math.max(0.12,Math.abs(s.a-ca)-0.42);
    for(i=0;i<n;i++){var u1=i/(n-1);P.push([s.a+(a1-s.a)*u1,0.4+1.5*u1+(i%2?0.28:-0.22)]);}
    wlNearTo(Math.sin(s.a),0.12,-Math.cos(s.a));c.geometry.dispose();c.geometry=crackJoin([wlCrack(P,0.62),wlCrack([[s.a,0.35],[s.a+sg*0.13,0.75],[s.a+sg*0.16,1.2],[s.a+sg*0.27,1.45]],0.42),wlCrack([[s.a,0],[s.a+sg*0.12,-0.3],[s.a+sg*0.17,-0.9]],0.42)]);
  }
}
var JGOLD=[1,0.95,0.12];
function crackJoin(l){var o=new THREE.BufferGeometry();['position','cu'].forEach(function(k){var n=0,a;l.forEach(function(g){n+=g.attributes[k].array.length;});a=new Float32Array(n);n=0;l.forEach(function(g){a.set(g.attributes[k].array,n);n+=g.attributes[k].array.length;});o.setAttribute(k,new THREE.BufferAttribute(a,3));});l.forEach(function(g){g.dispose();});return o;}
var dialV=new THREE.Vector3(),dialC=new THREE.Vector3(),dialZ=new THREE.Vector3(0,0,1);
function syncDrill(dt){
  var k,i,on=D.lock&&state!=='won';crust.visible=!!D.lock||JB.site===1;
  if(socket)socket.visible=!D.lock&&JB.site!==1;seamMove();var nx9=LV.seq?seqNext():-1;
  wlGemSync();wlShipSync(dt);
  for(k=0;k<6;k++){
    var q=SEAM[k],c=cracks[k],d=dials[k],live=on&&q&&q.pr<1;
    c.visible=!!(on&&q);d.bg.visible=d.fg.visible=!!live&&state==='play';d.gl.visible=!!live;if(!q)continue;
    q.hot*=Math.exp(-4*dt);for(i=0;i<players.length;i++)if(players[i].drill===k)q.hot=1;
    var pu=0.8+0.2*Math.sin(camClock*4+k),A=q.gold?JGOLD:wlSeam,B=q.gold?JGOLD:wlSeamHot,h=q.hot*0.55,wait=LV.seq&&!q.gold&&k!==nx9&&q.pr<1?0.28:1;pu*=wait;
    c.material.uniforms.h.value=q.hot;c.material.uniforms.pr.value=q.pr;c.material.color.setRGB((A[0]+(B[0]-A[0])*h)*(pu+0.3*h),(A[1]+(B[1]-A[1])*h)*(pu+0.3*h),(A[2]+(B[2]-A[2])*h)*(pu+0.3*h));
    if(!live)continue;
    d.gl.position.set(q.x*1.06,0.9,q.z*1.06);d.gl.material.opacity=0.14*pu+0.16*h;d.gl.scale.setScalar(2.6+q.pr+h);
    d.bg.position.set(q.x*1.06,0.95,q.z*1.06);W.localToWorld(d.bg.position);
    /* flat on the rock, tipped just enough towards the camera that it never closes to a line */
    d.up=(d.up||0)+((q.hot>0.3||q.pr>0?1:0)-(d.up||0))*Math.min(1,6*dt);dialV.set(q.x,0.9,q.z).normalize().transformDirection(W.matrixWorld);dialC.set(0,0,1).applyQuaternion(cam.quaternion);
    var fc=dialV.dot(dialC);dialV.addScaledVector(dialC,Math.max(0.35,1.1-Math.max(0,fc)*1.1)).normalize();d.bg.quaternion.setFromUnitVectors(dialZ,dialV);
    var hid=(fc<-0.15?0.45:1)*(wait<1?0.3:1),sp9=false;for(i=0;i<players.length;i++)if(players[i].drill===k&&players[i].spot)sp9=true;
    d.bg.material.color.setRGB(A[0],A[1],A[2]);if(LV.jobs&&sp9)d.fg.material.color.setRGB(0.45,1,0.55);else d.fg.material.color.setRGB(0.5*A[0]+0.5*B[0],0.5*A[1]+0.5*B[1],0.5*A[2]+0.5*B[2]);d.gl.material.color.setRGB(A[0],A[1],A[2]);d.bg.material.opacity=0.85*hid;d.fg.material.opacity=hid;
    d.bg.scale.setScalar(Math.max(0.5,cam.position.distanceTo(d.bg.position)/22)*(0.62+0.38*d.up)*(1+0.08*h*Math.sin(camClock*40)+(q.pr===0?0.07*Math.sin(camClock*4+k):0)));
    d.fg.position.copy(d.bg.position);d.fg.quaternion.copy(d.bg.quaternion);d.fg.scale.copy(d.bg.scale);
    d.fg.geometry.setDrawRange(0,Math.max(0,Math.round(q.pr*40))*6);
  }
}
