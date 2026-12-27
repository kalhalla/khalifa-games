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
/* ---------- the crew ----------
   Every astronaut is one skinned mesh on eleven loose bones, posed by hand each frame: there is nothing to run on in space, so there is no run.
   Rig space: feet at 0, helmet top at 2.15, facing +z. */
var CB={hip:0,chest:1,head:2,uaL:3,uaR:4,faL:5,faR:6,thL:7,thR:8,shL:9,shR:10},
    CJ=[[0,0.88,0],[0,1.06,0],[0,1.5,0],[0.37,1.36,0],[-0.37,1.36,0],[0.37,1.02,0],[-0.37,1.02,0],[0.17,0.82,0],[-0.17,0.82,0],[0.17,0.47,0],[-0.17,0.47,0]],
    ARM1=0.34,ARM2=0.40,LEG1=0.35,LEG2=0.40,crewGeo={},crewMat=null,toolMat=null;
function crewShape(color){
  var q=[],s,i,th,m=wlMat,W1=0xe9e6df,W2=0xc9cbd1,DK=0x23262e,GR=0x5b616e,cc=new THREE.Color(color),deep=cc.clone().multiplyScalar(0.7).getHex(),ca=color,
    mix=function(a,b,y0,y1){return function(x,y){var u=Math.max(0,Math.min(1,(y-y0)/(y1-y0)));u=u*u*(3-2*u);return [a,b,u];};},
    add=function(g,c,k,b,mm,sh){q.push({g:g,c:c,k:k,b:b,m:mm,s:sh});},
    torso=mix(CB.hip,CB.chest,0.9,1.12),ao=function(x,y,z){return Math.max(0.45,Math.min(1,0.55+(y-0.86)*1.6));};
  /* torso: cloth, a hard collar yoke, a belt with a winch ring for the rope */
  add(kitLathe([[0.02,0.66],[0.2,0.69],[0.29,0.77],[0.305,0.86]],16),deep,KM.cloth,CB.hip,m(0,0,0,0,0,0,1,1,0.84));
  add(kitLathe([[0.3,0.92],[0.325,1.0],[0.335,1.1],[0.345,1.2],[0.35,1.27]],16),ca,KM.cloth,torso,m(0,0,0,0,0,0,1,1,0.84),ao);
  add(kitLathe([[0.352,1.24],[0.375,1.27],[0.37,1.36],[0.32,1.44],[0.24,1.49],[0.22,1.5]],16),W1,KM.shell,CB.chest,m(0,0,0,0,0,0,1,1,0.86));
  add(new THREE.TorusGeometry(0.305,0.055,5,16).rotateX(Math.PI/2),DK,KM.rubber,CB.hip,m(0,0.89,0,0,0,0,1,1,0.88));
  add(new THREE.TorusGeometry(0.36,0.022,4,18).rotateX(Math.PI/2),0xd8b14a,KM.steel,CB.hip,m(0,0.9,0,0,0,0,1,1,0.9));
  add(new THREE.TorusGeometry(0.245,0.045,5,16).rotateX(Math.PI/2),0xb9bec9,KM.steel,CB.chest,m(0,1.5,0));
  /* chest unit: a dark box, three lamps, a small screen and a valve */
  add(kitBox(0.36,0.23,0.12,0.03),DK,KM.paint,CB.chest,m(0,1.2,0.3));add(new THREE.BoxGeometry(0.17,0.1,0.03),0x5fe6ff,KM.dim,CB.chest,m(-0.06,1.225,0.355));
  [0x5dff86,0xffc22e,0xff5a3a].forEach(function(c,i){add(new THREE.SphereGeometry(0.018,6,4),c,KM.lamp,CB.chest,m(0.075+i*0.042,1.25,0.362));});
  add(new THREE.CylinderGeometry(0.032,0.032,0.06,8).rotateX(Math.PI/2),0xd9551c,KM.shell,CB.chest,m(0.11,1.165,0.365));
  /* helmet: a hard shell with a stripe, a gold visor set in a dark frame, ear caps, two lamps */
  var hy=1.79,HR=0.365;
  add(new THREE.SphereGeometry(HR,20,13),ca,KM.shell,CB.head,m(0,hy,0));
  add(new THREE.SphereGeometry(HR+0.012,14,2,Math.PI*0.02,Math.PI*1.12,Math.PI/2-0.2,0.4).rotateZ(Math.PI/2),W1,KM.shell,CB.head,m(0,hy,0,0,0,0));
  var VX=0.315,VY=0.255,VZ=0.27,vz=0.135,ring=[];
  for(i=0;i<24;i++){th=i/24*6.2832;var lo=0,hi=HR-0.001,r0,k;for(k=0;k<24;k++){r0=(lo+hi)/2;var z0=Math.sqrt(HR*HR-r0*r0),e=Math.pow(r0*Math.cos(th)/VX,2)+Math.pow(r0*Math.sin(th)/VY,2)+Math.pow((z0-vz)/VZ,2);if(e<1)lo=r0;else hi=r0;}
    ring.push([r0*Math.cos(th)*1.03,hy-0.005+r0*Math.sin(th)*1.03,Math.sqrt(HR*HR-r0*r0)+0.006]);}
  add(new THREE.SphereGeometry(1,16,10,0,Math.PI,0.25,Math.PI-0.5),0xffb648,KM.glass,CB.head,m(0,hy-0.005,vz,0,0,0,VX,VY,VZ));
  add(kitTube(ring,0.032,24,5,true),DK,KM.rubber,CB.head);
  for(s=-1;s<=1;s+=2){
    add(new THREE.CylinderGeometry(0.115,0.13,0.07,14).rotateZ(-s*Math.PI/2),GR,KM.paint,CB.head,m(s*0.365,hy-0.02,-0.03));add(new THREE.CylinderGeometry(0.07,0.075,0.03,12).rotateZ(-s*Math.PI/2),W1,KM.shell,CB.head,m(s*0.405,hy-0.02,-0.03));
    add(new THREE.CylinderGeometry(0.052,0.04,0.12,10).rotateX(Math.PI/2),DK,KM.paint,CB.head,m(s*0.3,hy+0.24,0.13));add(new THREE.CircleGeometry(0.042,10),0xfff2cf,KM.lamp,CB.head,m(s*0.3,hy+0.24,0.192));
  }
  add(new THREE.CylinderGeometry(0.008,0.012,0.3,5),DK,KM.paint,CB.head,m(-0.33,hy+0.3,-0.12,-0.25,0,0.15));add(new THREE.SphereGeometry(0.022,6,4),0xff5a3a,KM.lamp,CB.head,m(-0.355,hy+0.45,-0.157));
  /* backpack: shell, two tanks with a band of the owner's colour, nozzles, a status strip, hoses */
  add(kitBox(0.6,0.68,0.24,0.06),ca,KM.shell,CB.chest,m(0,1.2,-0.37));add(new THREE.BoxGeometry(0.4,0.2,0.06),GR,KM.paint,CB.chest,m(0,1.43,-0.5));add(new THREE.BoxGeometry(0.24,0.045,0.03),ca,KM.lamp,CB.chest,m(0,1.43,-0.535));
  for(s=-1;s<=1;s+=2){
    add(kitLathe([[0.001,-0.33],[0.07,-0.31],[0.115,-0.24],[0.115,0.24],[0.07,0.31],[0.001,0.33]],12),W1,KM.shell,CB.chest,m(s*0.165,1.14,-0.52));
    add(new THREE.CylinderGeometry(0.119,0.119,0.09,12,1,true),ca,KM.shell,CB.chest,m(s*0.165,1.27,-0.52));add(new THREE.CylinderGeometry(0.119,0.119,0.03,12,1,true),DK,KM.rubber,CB.chest,m(s*0.165,0.98,-0.52));
    add(kitLathe([[0.035,0.1],[0.045,0.02],[0.095,-0.12],[0.085,-0.12],[0.035,0]],10),GR,KM.steel,CB.chest,m(s*0.31,0.98,-0.5,2.0-Math.PI/2+0.35,0,0));
    add(new THREE.BoxGeometry(0.09,0.12,0.14),DK,KM.paint,CB.chest,m(s*0.31,1.06,-0.42));
    add(kitTube([[s*0.2,1.5,-0.4],[s*0.36,1.6,-0.3],[s*0.43,1.52,-0.02],[s*0.33,1.4,0.22],[s*0.16,1.26,0.33]],0.03,9,5),0x343944,KM.rubber,CB.chest);
    /* arms: hard shoulder, cloth sleeve, ribbed elbow, white forearm, a cuff of colour, a dark glove */
    var U=s>0?CB.uaL:CB.uaR,F=s>0?CB.faL:CB.faR,X=s*0.37,el=mix(F,U,0.96,1.08),ov=function(x,y,z){return 1;};
    add(new THREE.SphereGeometry(0.155,10,6),W1,KM.shell,U,m(X,1.37,0,0,0,0,1,0.95,1));
    add(kitLathe([[0.115,1.12],[0.125,1.2],[0.12,1.3]],10),ca,KM.cloth,U,m(X,0,0));
    add(kitLathe([[0.1,0.94],[0.122,0.96],[0.104,0.98],[0.124,1.0],[0.104,1.02],[0.124,1.04],[0.104,1.06],[0.122,1.08],[0.106,1.1],[0.12,1.12]],8),GR,KM.rubber,el,m(X,0,0));
    add(kitLathe([[0.085,0.77],[0.115,0.79],[0.122,0.9],[0.1,0.95]],10),W1,KM.shell,F,m(X,0,0));add(new THREE.CylinderGeometry(0.12,0.112,0.05,10,1,true),ca,KM.shell,F,m(X,0.815,0));
    add(kitBox(0.13,0.17,0.17,0.055),DK,KM.rubber,F,m(X,0.67,0.01));add(new THREE.BoxGeometry(0.05,0.1,0.06),DK,KM.rubber,F,m(X-s*0.075,0.71,0.07,0.5,0,s*0.3));
    /* legs: cloth thigh, knee plate, white shin, colour band, heavy boot */
    var T=s>0?CB.thL:CB.thR,H=s>0?CB.shL:CB.shR,Lx=s*0.17,kn=mix(H,T,0.4,0.54);
    add(kitLathe([[0.12,0.56],[0.145,0.64],[0.155,0.74],[0.14,0.84],[0.05,0.88]],11),ca,KM.cloth,T,m(Lx,0,0));
    add(kitLathe([[0.115,0.38],[0.138,0.4],[0.116,0.425],[0.14,0.45],[0.118,0.475],[0.14,0.5],[0.118,0.525],[0.138,0.55],[0.118,0.575]],9),GR,KM.rubber,kn,m(Lx,0,0));
    add(kitBox(0.17,0.2,0.08,0.035),W1,KM.shell,H,m(Lx,0.46,0.125));
    add(kitLathe([[0.13,0.17],[0.14,0.2],[0.138,0.32],[0.115,0.4]],11),W1,KM.cloth,H,m(Lx,0,0));add(new THREE.CylinderGeometry(0.146,0.146,0.05,11,1,true),ca,KM.shell,H,m(Lx,0.235,0));
    add(kitBox(0.23,0.18,0.38,0.065),DK,KM.rubber,H,m(Lx,0.11,0.045));add(new THREE.BoxGeometry(0.25,0.06,0.4),0x3d424e,KM.rubber,H,m(Lx,0.03,0.045));
  }
  return kitMerge(q,true);
}
/* the drill: a motor with cooling fins and two grips, and a fluted bit that turns. Local: rear grip at 0, bit along +z */
function drillShape(color){
  var q=[],m=wlMat,i,DK=0x23262e,add=function(g,c,k,mm){q.push({g:g,c:c,k:k,m:mm});};
  add(new THREE.CylinderGeometry(0.15,0.17,0.46,14).rotateX(Math.PI/2),0xf0a51e,KM.paint,m(0,0,0.27));
  for(i=0;i<5;i++)add(new THREE.CylinderGeometry(0.185,0.185,0.025,14).rotateX(Math.PI/2),DK,KM.steel,m(0,0,0.13+i*0.055));
  add(new THREE.CylinderGeometry(0.19,0.15,0.1,14).rotateX(Math.PI/2),0x8f97a5,KM.steel,m(0,0,0.53));add(new THREE.CylinderGeometry(0.2,0.2,0.05,14).rotateX(Math.PI/2),color,KM.shell,m(0,0,0.45));
  add(kitBox(0.16,0.2,0.16,0.04),DK,KM.paint,m(0,-0.02,-0.02));add(kitTube([[0,-0.1,-0.05],[0,-0.2,0.0],[0,-0.23,0.1],[0,-0.14,0.17]],0.035,8,6),DK,KM.rubber);
  add(kitTube([[-0.13,0.05,0.42],[-0.2,0.17,0.44],[0,0.29,0.44],[0.2,0.17,0.44],[0.13,0.05,0.42]],0.034,12,6),DK,KM.rubber);
  add(new THREE.BoxGeometry(0.09,0.07,0.2),0x343944,KM.paint,m(0.12,0.13,0.2));add(new THREE.SphereGeometry(0.02,6,4),0x5dff86,KM.lamp,m(0.14,0.17,0.28));
  return kitMerge(q);
}
function bitShape(){
  var U=15,Z=12,p=[],ix=[],i,j,g=new THREE.BufferGeometry();
  for(j=0;j<=Z;j++)for(i=0;i<=U;i++){var v=j/Z,a=i/U*6.2832,f=(a*3/6.2832+v*3.2)%1,r=(0.2*Math.pow(1-v,0.8)+0.004)*(0.72+0.42*(1-f)*(1-f*0.2));p.push(Math.cos(a)*r,Math.sin(a)*r,v*0.86);}
  for(j=0;j<Z;j++)for(i=0;i<U;i++){var a0=j*(U+1)+i,b0=a0+U+1;ix.push(a0,a0+1,b0,a0+1,b0+1,b0);}
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();
  return kitMerge([{g:g,c:0xc3c9d4,k:KM.steel},{g:new THREE.CylinderGeometry(0.16,0.19,0.1,12).rotateX(Math.PI/2),c:0x3a3f4a,k:KM.steel,m:wlMat(0,0,-0.03)}]);
}
var tipGeo=null;
function tipShape(){ /* a harpoon: shaft, barbed head, collar */
  var q=[{g:new THREE.CylinderGeometry(0.05,0.05,0.4,8).rotateX(Math.PI/2),c:0x9aa3b2,k:KM.steel,m:wlMat(0,0,-0.24)},{g:new THREE.ConeGeometry(0.13,0.36,4).rotateX(Math.PI/2),c:0xe8edf5,k:KM.steel,m:wlMat(0,0,0.1),f:1},{g:new THREE.CylinderGeometry(0.095,0.095,0.09,10).rotateX(Math.PI/2),c:0xffb52a,k:KM.lamp,m:wlMat(0,0,-0.1)}],i;
  for(i=0;i<3;i++)q.push({g:new THREE.ConeGeometry(0.035,0.24,4).translate(0,0.12,0),c:0xc3c9d4,k:KM.steel,m:wlMat(0,0,0,0,0,i*2.0944).multiply(wlMat(0,0.05,0.06,-2.35,0,0))});
  return kitMerge(q);
}
var edgeW={value:0.03};
/* a plain stand-in that only throws the shadow: nobody can count the ribs on a sleeve in its shadow */
function crewShade(){var q=[],m=wlMat,s,a=function(g,b,mm){q.push({g:g,b:b,m:mm});};
  a(new THREE.SphereGeometry(0.39,9,6),CB.head,m(0,1.79,0));a(new THREE.CylinderGeometry(0.33,0.29,0.8,8),CB.chest,m(0,1.1,0));a(new THREE.BoxGeometry(0.62,0.7,0.36),CB.chest,m(0,1.2,-0.44));
  for(s=-1;s<=1;s+=2){a(new THREE.CylinderGeometry(0.14,0.11,0.42,6),s>0?CB.uaL:CB.uaR,m(s*0.37,1.2,0));a(new THREE.CylinderGeometry(0.11,0.12,0.46,6),s>0?CB.faL:CB.faR,m(s*0.37,0.8,0));a(new THREE.CylinderGeometry(0.15,0.13,0.4,6),s>0?CB.thL:CB.thR,m(s*0.17,0.66,0));a(new THREE.CylinderGeometry(0.13,0.14,0.4,6),s>0?CB.shL:CB.shR,m(s*0.17,0.28,0));a(new THREE.BoxGeometry(0.23,0.2,0.38),s>0?CB.shL:CB.shR,m(s*0.17,0.1,0.045));}
  return kitMerge(q,true);}
function mkPlayer(color,th,human){
  if(!crewMat){crewMat=kitMat({skinning:true,envMapIntensity:1.0},0.75);crewMat.stencilWrite=true;crewMat.stencilRef=1;crewMat.stencilZPass=THREE.ReplaceStencilOp;toolMat=kitMat({envMapIntensity:0.9},0.4);tipGeo=tipShape();}
  var g=new THREE.Group(),rig=new THREE.Group(),bones=[],inv=[],i;g.add(rig);W.add(g);
  for(i=0;i<CJ.length;i++){var b=new THREE.Bone();b.position.set(CJ[i][0],CJ[i][1],CJ[i][2]);bones.push(b);inv.push(new THREE.Matrix4().makeTranslation(-CJ[i][0],-CJ[i][1],-CJ[i][2]));}
  var body=new THREE.SkinnedMesh(crewShape(color),crewMat);bones.forEach(function(b){rig.add(b);});rig.add(body);
  body.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());body.receiveShadow=true;body.frustumCulled=false;
  var shd=new THREE.SkinnedMesh(crewGeo.shade||(crewGeo.shade=crewShade()),new THREE.MeshBasicMaterial({skinning:true,colorWrite:false,depthWrite:false}));shd.bind(body.skeleton,new THREE.Matrix4());shd.castShadow=true;shd.frustumCulled=false;shd.raycast=function(){};rig.add(shd);
  /* yours alone: a line round you in your colour, and a ghost of you wherever something stands in the way */
  var edge=[0,1].map(function(k){var m=new THREE.MeshBasicMaterial({color:color,skinning:true,side:k?THREE.FrontSide:THREE.BackSide,transparent:!!k,opacity:k?0.42:1,depthWrite:false,depthFunc:k?THREE.GreaterDepth:THREE.LessEqualDepth,toneMapped:false,fog:false});
    if(k){m.stencilWrite=true;m.stencilRef=1;m.stencilFunc=THREE.NotEqualStencilFunc;m.stencilZPass=THREE.ReplaceStencilOp;} /* only where you are not already in plain view */
    m.onBeforeCompile=function(sh){sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*'+(k?'0.':'edgeW')+';').replace('void main() {','uniform float edgeW;\nvoid main() {');sh.uniforms.edgeW=edgeW;};
    m.customProgramCacheKey=function(){return 'edge'+k;};var o=new THREE.SkinnedMesh(body.geometry,m);o.bind(body.skeleton,new THREE.Matrix4());o.frustumCulled=false;o.renderOrder=k?3:-1;o.visible=false;o.raycast=function(){};rig.add(o);return o;});
  var dr=new THREE.Group(),mo=new THREE.Mesh(drillShape(color),toolMat),bit=new THREE.Mesh(crewGeo.bit||(crewGeo.bit=bitShape()),toolMat);bit.position.z=0.58;mo.castShadow=bit.castShadow=true;dr.add(mo,bit);dr.userData.bit=bit;rig.add(dr);
  var line=mkRope();W.add(line);
  var tip=new THREE.Mesh(tipGeo,toolMat);tip.visible=false;tip.castShadow=true;W.add(tip);
  var sp=polar(th);
  return {pos:V(sp.x,sp.z),vel:V(0,0),r:0.6,m:1,g:g,rig:rig,bones:bones,body:body,edge:edge,color:color,thrusting:false,human:human,rope:null,line:line,tip:tip,sp:sp,
          respawn:0,distract:0,dd:V(0,0),slot:1,face:V(0,1),input:V(0,0),fireCd:0,flash:0,fx:0,fz:0,rid:0,remote:false,netIn:{x:0,z:0,at:0},dr:dr,drill:-1,sk:-1,nat:0,nx:0,nz:0,nvx:0,nvz:0,
          yaw:Math.PI,pose:null,noz:[new THREE.Vector3(),new THREE.Vector3()],nozD:new THREE.Vector3(0,0,-1),waist:new THREE.Vector3()};
}
var players=[
  mkPlayer(0xff6a1f,-0.6,true),
  mkPlayer(0x1f9bff,0.6,false),
  mkPlayer(0x4ecb52,-1.2,false)
];
players[1].slot=1;players[2].slot=-1;
var astro=true; /* the crew are ready as soon as the page is */

/* ---------- posing ---------- */
var cwA=new THREE.Vector3(),cwB=new THREE.Vector3(),cwC=new THREE.Vector3(),cwX=new THREE.Vector3(),cwY=new THREE.Vector3(),cwZ=new THREE.Vector3(),cwM=new THREE.Matrix4(),cwQ=new THREE.Quaternion(),cwE=new THREE.Euler(),cwQ2=new THREE.Quaternion();
/* turn a limb that hangs down so that it points along dir, with its front towards pole */
function crewAim(b,dir,pole){cwY.copy(dir).negate();cwZ.copy(pole).addScaledVector(cwY,-pole.dot(cwY));if(cwZ.lengthSq()<1e-6)cwZ.set(0,0,1);cwZ.normalize();cwX.crossVectors(cwY,cwZ);cwM.makeBasis(cwX,cwY,cwZ);b.quaternion.setFromRotationMatrix(cwM);}
/* two bones from S reaching for T, bending towards pole */
function crewReach(bU,bL,S,T,l1,l2,pole,front){
  cwA.subVectors(T,S);var d=Math.max(0.12,Math.min((l1+l2)*0.995,cwA.length()));cwA.normalize();
  var c=(l1*l1+d*d-l2*l2)/(2*l1*d),s=Math.sqrt(Math.max(0,1-c*c));cwB.copy(pole).addScaledVector(cwA,-pole.dot(cwA)).normalize();
  cwC.copy(cwA).multiplyScalar(c).addScaledVector(cwB,s);bU.position.copy(S);bL.position.copy(S).addScaledVector(cwC,l1);crewAim(bU,cwC,front||cwB);
  cwC.copy(S).addScaledVector(cwA,d).sub(bL.position).normalize();crewAim(bL,cwC,front||cwB);
}
var CP={hL:[0,0,0],hR:[0,0,0],fL:[0,0,0],fR:[0,0,0],sp:[0,0,0],hd:[0,0],lean:0,roll:0,tl:[0,0,0,0,0]};
function crewPose(p,i,dt){
  var c=camClock,P=p.pose||(p.pose={hL:[0.5,0.9,0.2],hR:[-0.5,0.9,0.2],fL:[0.18,0.1,0],fR:[-0.18,0.1,0],sp:[0,0,0],hd:[0,0],lean:0,roll:0,tl:[0,1,0.1,0.4,0],tum:0,vx:0,vz:0,q:new THREE.Quaternion()}),
      Q=CP,sp=Math.hypot(p.vel.x,p.vel.z),dq=D.lock&&p.drill>=0?SEAM[p.drill]:null,won=state==='won',a=c*0.9+i*2.1,b=c*0.63+i*1.3,k,
      il=Math.hypot(p.input.x,p.input.z),thr=p.thrusting&&il>0.05&&p.respawn<=0&&(state==='play'||state==='menu');
  /* which way to face: the seam, then the way the pack is pushing, then the way we drift */
  var want=p.yaw;if(dq)want=Math.atan2(dq.x*0.8-p.pos.x,dq.z*0.8-p.pos.z);else if(D.lock&&Math.hypot(p.pos.x,p.pos.z)<RR+3.2)want=Math.atan2(-p.pos.x,-p.pos.z);else if(thr)want=Math.atan2(p.input.x,p.input.z);else if(p.rope&&p.rope.type==='d')want=Math.atan2(D.pos.x-p.pos.x,D.pos.z-p.pos.z);else if(sp>0.6)want=Math.atan2(p.vel.x,p.vel.z);
  if(p.aimT>0)want=p.aim;
  var dy=want-p.yaw;dy-=Math.round(dy/6.2832)*6.2832;var turn=Math.max(-5.5*dt,Math.min(5.5*dt,dy*Math.min(1,(thr||dq?7:3)*dt)));p.yaw+=turn;
  /* a knock sends them tumbling for a moment */
  var kx=p.vel.x-P.vx,kz=p.vel.z-P.vz,kn=Math.hypot(kx,kz);P.vx=p.vel.x;P.vz=p.vel.z;if(kn>2.6&&dt>0)P.tum=Math.min(1.4,P.tum+kn*0.12);P.tum*=Math.exp(-1.5*dt);var tum=P.tum;
  var sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),rx=0,rz=1,rope=(p.rope||p.flash>0)&&p.line.visible;
  if(rope){var ex=p.line.userData.pts,ax=ex[45]-p.pos.x,az=ex[47]-p.pos.z,al=Math.hypot(ax,az)||1;ax/=al;az/=al;rx=ax*cy-az*sy;rz=ax*sy+az*cy;}
  var sw=0.05+0.05*tum;
  /* feet and hands at rest: a loose, floating crouch */
  function set(o,x,y,z){o[0]=x;o[1]=y;o[2]=z;}
  set(Q.fL,0.2+0.03*Math.sin(a),0.2+sw*Math.sin(a*1.3),-0.12+sw*Math.sin(b*1.7));set(Q.fR,-0.2-0.03*Math.sin(b),0.14+sw*Math.sin(a*1.1+2),-0.26+sw*Math.sin(b*1.4+1));
  set(Q.hL,0.52+sw*Math.sin(b*1.2),0.98+sw*Math.sin(a+1),0.26+sw*Math.sin(b*1.5));set(Q.hR,-0.52-sw*Math.sin(a*1.1),0.95+sw*Math.sin(b+2),0.24+sw*Math.sin(a*1.4));
  set(Q.sp,0.08,0,0.05*Math.sin(b));Q.lean=0.10;Q.roll=0.09*Math.sin(c*0.55+i*1.7);
  set(Q.tl,-0.06,1.02,0.14,0);Q.tl[3]=0.02;Q.tl[4]=0.18; /* tool: x,y,z, pitch down, yaw */
  if(thr){Q.lean=0.42;set(Q.fL,0.15+0.02*Math.sin(a),0.26+0.05*Math.sin(c*3+i),-0.42);set(Q.fR,-0.15,0.16+0.05*Math.sin(c*3+i+2),-0.5);set(Q.hL,0.46,0.86,0.02+0.05*Math.sin(a));set(Q.hR,-0.46,0.86,0.02+0.05*Math.sin(b));Q.sp[0]=0.05;Q.tl[3]=-0.22;Q.tl[4]=0.10;}
  if(dq){var j=0.012*Math.sin(c*61);Q.lean=0.3;Q.roll=0.02*Math.sin(c*47);set(Q.fL,0.27,0.13,-0.12);set(Q.fR,-0.25,0.2,-0.52);set(Q.sp,0.12,0.12,0);set(Q.tl,-0.02+j,1.0+j*0.6,0.16+0.05*Math.sin(c*2.3+i)+j,0);Q.tl[3]=-0.26;Q.tl[4]=0;}
  /* a hand on the rope, and a twist towards the load */
  var gripL=false,gripR=false;
  if(rope&&!D.lock){var pull=Math.max(0,-rz);Q.sp[1]=Math.max(-0.7,Math.min(0.7,Math.atan2(rx,Math.max(0.35,rz))*0.6));if(rx>=0){set(Q.hL,rx*0.52+0.1,0.98,rz*0.5);gripL=true;if(rz>0.3){set(Q.hR,rx*0.3-0.02,0.95,rz*0.36);gripR=true;}}else{set(Q.hR,rx*0.52-0.1,0.98,rz*0.5);gripR=true;if(rz>0.3){set(Q.hL,rx*0.3+0.02,0.95,rz*0.36);gripL=true;}}Q.lean+=0.12*pull;}
  if(p.fireCd>0.22&&!D.lock){set(rx>0?Q.hL:Q.hR,rx*0.62+(rx>0?0.2:-0.2),1.25,rz*0.62);}
  if(won){var w=Math.sin(c*7+i*2);set(Q.hL,0.42+0.08*w,2.0+0.08*w,0.12);set(Q.hR,-0.42+0.08*w,1.95-0.08*w,0.12);set(Q.fL,0.24,0.2+0.1*w,-0.1);set(Q.fR,-0.24,0.2-0.1*w,-0.2);Q.lean=0;Q.sp[0]=-0.12;}
  if(tum>0.05){var u=Math.min(1,tum);Q.hL[0]+=0.2*u;Q.hL[1]+=0.35*u*Math.sin(c*6+i);Q.hR[0]-=0.2*u;Q.hR[1]+=0.35*u*Math.sin(c*6.7+i+2);Q.fL[2]+=0.35*u*Math.sin(c*5+i);Q.fR[2]+=0.35*u*Math.sin(c*5.6+i+1);Q.roll+=0.9*u*Math.sin(c*3.1+i);Q.lean+=0.6*u*Math.sin(c*2.6+i);}
  Q.roll+=Math.max(-0.45,Math.min(0.45,-turn/Math.max(dt,0.004)*0.07));
  /* the head looks at what matters */
  var lx=D.lock?0:D.pos.x-p.pos.x,lz=D.lock?-6:D.pos.z-p.pos.z;if(D.lock&&!dq){lx=D.pos.x-p.pos.x;lz=D.pos.z-p.pos.z;}
  var hyw=Math.atan2(lx,lz)-p.yaw;hyw-=Math.round(hyw/6.2832)*6.2832;Q.hd[0]=dq?0:(Math.abs(hyw)>2.2?0.2*Math.sin(b*0.7):Math.max(-0.95,Math.min(0.95,hyw)));Q.hd[1]=dq?-0.1:-Q.lean*0.75+0.06*Math.sin(b);
  /* ease everything towards the pose it wants */
  var f=1-Math.exp(-(tum>0.3?14:8)*dt),e=function(A,B){for(k=0;k<B.length;k++)A[k]+=(B[k]-A[k])*f;};
  e(P.hL,Q.hL);e(P.hR,Q.hR);e(P.fL,Q.fL);e(P.fR,Q.fR);e(P.sp,Q.sp);e(P.tl,Q.tl);e(P.hd,Q.hd);P.lean+=(Q.lean-P.lean)*f*0.6;P.roll+=(Q.roll-P.roll)*f;
  /* the whole body turns about the waist, not the feet */
  p.g.position.set(p.pos.x,p.hy,p.pos.z);p.g.rotation.set(0,p.yaw,0);
  var R=p.rig;R.rotation.set(P.lean,0,P.roll);R.position.set(0,1,0).applyEuler(R.rotation).negate();R.position.y+=1;
  var B=p.bones;B[0].position.fromArray(CJ[0]);B[0].quaternion.setFromEuler(cwE.set(P.sp[0]*0.3,P.sp[1]*0.25,0));
  B[1].position.fromArray(CJ[1]);B[1].quaternion.setFromEuler(cwE.set(P.sp[0],P.sp[1],P.sp[2]));var qC=B[1].quaternion,oC=B[1].position;
  B[2].position.set(0,0.44,0).applyQuaternion(qC).add(oC);B[2].quaternion.setFromEuler(cwE.set(P.hd[1],P.hd[0]-P.sp[1]*0.6,0.05*Math.sin(b),'YXZ')).premultiply(qC);cwE.order='XYZ';
  /* the tool, then hands on its grips */
  var mine=p===ME()&&state==='play';p.edge[0].visible=p.edge[1].visible=mine;if(mine)edgeW.value=Math.max(0.022,Math.min(0.09,cam.position.distanceTo(cwA.setFromMatrixPosition(p.g.matrixWorld))*0.0026));
  var tool=(!!D.lock||p.job==='g')&&!won;p.dr.userData.bit.visible=isDig(p);p.dr.visible=tool;
  if(tool){p.dr.position.set(P.tl[0],P.tl[1],P.tl[2]);p.dr.rotation.set(P.tl[3],P.tl[4],0,'YXZ');p.dr.updateMatrix();p.dr.userData.bit.rotation.z+=dt*(dq?24:0.8);}
  for(k=0;k<2;k++){var L=k===0,s=L?1:-1,S=cwSh.set(s*0.37,0.30,0).applyQuaternion(qC).add(oC),T=cwT.fromArray(L?P.hL:P.hR);
    if(tool){T.set(L?0.13:-0.02,L?0.24:-0.14,L?0.43:0.0).applyMatrix4(p.dr.matrix);}
    crewReach(B[3+k],B[5+k],S,T,ARM1,ARM2,cwP.set(s*0.9,-0.75,-0.35));
    S=cwSh.set(s*0.17,-0.06,0).applyQuaternion(B[0].quaternion).add(B[0].position);T.fromArray(L?P.fL:P.fR);crewReach(B[7+k],B[9+k],S,T,LEG1,LEG2,cwP.set(s*0.18,0.1,1),cwP2.set(s*0.1,0.25,1));}
  p.g.updateMatrixWorld(true);
  /* where the nozzles and the belt are, in the space everything floats in */
  for(k=0;k<2;k++){p.noz[k].set((k?-1:1)*0.31,0.98-1.06-0.08,-0.62).applyQuaternion(qC).add(oC).applyMatrix4(R.matrix).applyMatrix4(p.g.matrix);}
  p.nozD.set(0,-0.36,-1).applyQuaternion(qC).applyQuaternion(R.quaternion).applyQuaternion(p.g.quaternion).normalize();
  /* the nozzles swivel: the flame always leaves opposite to the push */
  if(thr){cwP.set(-p.input.x/il,-0.16,-p.input.z/il).normalize();p.nozD.lerp(cwP,0.85).normalize();}
  p.waist.set(0,0.9,0).applyMatrix4(R.matrix).applyMatrix4(p.g.matrix);
}
var cwSh=new THREE.Vector3(),cwT=new THREE.Vector3(),cwP=new THREE.Vector3(),cwP2=new THREE.Vector3();
