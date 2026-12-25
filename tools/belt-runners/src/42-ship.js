/* the ship: a C-shaped cradle. Haul the diamond in through the open port, facing the rock, to dock */
var SH={x:0,z:-14,hx:0,hz:-14,vx:0,vz:0,ang:0,av:0,m:35,I:600,r:4.6,ri:3.4,walls:[],nx:0,nz:0,nang:0,nvx:0,nvz:0,nav:0,nat:0},shipFx=0;
var shipG=new THREE.Group(),dockGlow,dockMat,portLights=[];
W.add(shipG);
/* everything that does not depend on the size of the diamond is made once and kept */
var wlShip=null;
/* one painted sheet dresses the whole ship: port walls (top), outer plates (middle), warning stripes, name plate and plain paint (bottom) */
function wlShipTex(){
  var cv=document.createElement('canvas');cv.width=1024;cv.height=512;var c=cv.getContext('2d'),i,x,y,R=wlSeed(88);
  function rivets(x0,y0,x1,y1){c.fillStyle='rgba(20,24,40,.55)';for(var x=x0+7;x<x1;x+=16){c.fillRect(x,y0+4,3,3);c.fillRect(x,y1-7,3,3);}}
  /* inside the port: dark plates, lit slots, and big arrows that all point to the back of the bay */
  c.fillStyle='#39435c';c.fillRect(0,0,1024,200);
  for(i=0;i<16;i++){x=i*64;c.fillStyle=['#46526f','#3d4865','#505d7c'][i%3];c.fillRect(x+2,22,60,150);c.fillStyle='rgba(255,255,255,.10)';c.fillRect(x+2,22,60,3);rivets(x+2,26,x+62,172);
    if(i%4===1){c.fillStyle='#10141f';c.fillRect(x+18,44,28,104);c.fillStyle='#7feaff';c.fillRect(x+24,50,16,92);}
    if(i%4===3){c.fillStyle='#262e42';c.fillRect(x+10,50,44,40);for(y=0;y<4;y++){c.fillStyle='#5d6a8a';c.fillRect(x+13,54+y*9,38,4);}c.fillStyle='#ff8a2a';c.fillRect(x+12,108,18,8);c.fillStyle='#e6ecf8';c.fillRect(x+34,108,16,8);}
  }
  c.fillStyle='#161b28';c.fillRect(0,0,1024,20);c.fillRect(0,174,1024,26);
  for(i=-1;i<40;i++){c.fillStyle='#ffc22e';c.beginPath();c.moveTo(i*28,198);c.lineTo(i*28+14,198);c.lineTo(i*28+28,178);c.lineTo(i*28+14,178);c.fill();}
  /* arrows run in from both lips towards the back wall */
  for(i=0;i<3;i++)[1,-1].forEach(function(s){x=s>0?96+i*130:1024-96-i*130;c.strokeStyle='#4dff8f';c.lineWidth=11;c.beginPath();c.moveTo(x-s*13,74);c.lineTo(x+s*13,98);c.lineTo(x-s*13,122);c.stroke();});
  /* outside: pale plates with panel lines, scuffs and an orange belt */
  c.fillStyle='#b9c0d0';c.fillRect(0,204,1024,196);
  for(i=0;i<20;i++)for(y=0;y<3;y++){x=i*51.2;var q=0.9+R()*0.2;c.fillStyle='rgb('+Math.round(178*q)+','+Math.round(186*q)+','+Math.round(204*q)+')';c.fillRect(x+1.5,206+y*64,48.5,61);}
  c.fillStyle='#d9551c';c.fillRect(0,284,1024,26);c.fillStyle='#8c3410';c.fillRect(0,310,1024,4);c.fillStyle='#f4f6fb';c.fillRect(0,279,1024,4);
  for(i=0;i<60;i++){c.fillStyle='rgba(40,34,50,'+(0.05+R()*0.12)+')';c.fillRect(R()*1024,204+R()*180,4+R()*30,2+R()*12);}
  rivets(0,204,1024,398);
  /* stripes */
  c.fillStyle='#171a22';c.fillRect(0,404,250,108);c.save();c.beginPath();c.rect(0,404,250,108);c.clip();c.fillStyle='#ffbf26';for(i=-4;i<8;i++){c.beginPath();c.moveTo(i*50,512);c.lineTo(i*50+25,512);c.lineTo(i*50+133,404);c.lineTo(i*50+108,404);c.fill();}c.restore();
  /* the name plate */
  c.fillStyle='#10131d';c.fillRect(256,404,512,108);c.strokeStyle='#ff8a2a';c.lineWidth=5;c.strokeRect(262,410,500,96);
  c.fillStyle='#fff3d6';c.font='900 66px "Arial Black",Impact,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('MAGPIE',530,460,330);
  c.fillStyle='#43e0ff';c.beginPath();c.moveTo(306,436);c.lineTo(334,436);c.lineTo(346,450);c.lineTo(320,486);c.lineTo(294,450);c.fill();c.fillStyle='#d8fbff';c.beginPath();c.moveTo(306,436);c.lineTo(334,436);c.lineTo(320,450);c.fill();
  c.fillStyle='#ff8a2a';c.font='900 26px Arial,sans-serif';c.fillText('07',728,460);
  c.fillStyle='#ffffff';c.fillRect(776,404,248,108);
  var t=new THREE.CanvasTexture(cv);t.anisotropy=4;return t;
}
function wlPaintTex(w,h,f){var cv=document.createElement('canvas');cv.width=w;cv.height=h;f(cv.getContext('2d'));return new THREE.CanvasTexture(cv);}
function wlShipKit(){
  var o={},no=function(){};
  o.tex=wlShipTex();
  o.paint=new THREE.MeshStandardMaterial({color:0xffffff,map:o.tex,emissive:0xffffff,emissiveMap:o.tex,emissiveIntensity:0.16,roughness:0.55,metalness:0.25,envMap:ENV,envMapIntensity:0.55,side:THREE.DoubleSide});
  o.metal=kitMat({envMapIntensity:0.75},0.3);
  o.lit=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  o.light=new THREE.PointLight(0x9ff0ff,1.0,12,1.6);
  /* landing circle on the floor of the port: rings, a cross-hair and chevrons, all pointing home */
  dockMat=new THREE.MeshBasicMaterial({transparent:true,opacity:0.2,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,blending:THREE.AdditiveBlending,map:wlPaintTex(256,256,function(c){
    var i;c.fillStyle='#000';c.fillRect(0,0,256,256);c.fillStyle='#2c2c2c';c.beginPath();c.arc(128,128,126,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=7;c.beginPath();c.arc(128,128,118,0,7);c.stroke();c.lineWidth=4;c.beginPath();c.arc(128,128,48,0,7);c.stroke();
    for(i=0;i<4;i++){c.save();c.translate(128,128);c.rotate(i*Math.PI/2);c.lineWidth=11;c.strokeStyle='#ddd';c.beginPath();c.moveTo(-20,-96);c.lineTo(0,-72);c.lineTo(20,-96);c.stroke();c.restore();}})});
  dockMat.color.setRGB(0.9,2.8,1.4);
  /* the approach: chevrons of light that run from the rock into the port */
  o.runT=wlPaintTex(64,64,function(c){c.fillStyle='#000';c.fillRect(0,0,64,64);c.strokeStyle='#fff';c.lineWidth=11;c.beginPath();c.moveTo(6,14);c.lineTo(32,42);c.lineTo(58,14);c.stroke();});o.runT.wrapT=THREE.RepeatWrapping;
  o.run=new THREE.MeshBasicMaterial({map:o.runT,vertexColors:true,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false});
  /* engine plumes */
  o.pl=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:false});
  /* four padded rams that close on the diamond once it is in */
  var q=[];q.push({g:new THREE.CylinderGeometry(0.2,0.2,1.2,8).rotateX(Math.PI/2),c:0xc4ccda,m:wlMat(0,0,0.5)},{g:new THREE.CylinderGeometry(0.34,0.34,0.4,10).rotateX(Math.PI/2),c:0x23272f,m:wlMat(0,0,0.75)},
    {g:new THREE.BoxGeometry(1.15,1.5,0.18),c:0xe05a1e,m:wlMat(0,0,-0.1)},{g:new THREE.BoxGeometry(0.95,1.25,0.16),c:0x20242c,m:wlMat(0,0,-0.24)},{g:new THREE.BoxGeometry(0.95,0.14,0.1),c:0xffc22e,m:wlMat(0,0.36,-0.33)},{g:new THREE.BoxGeometry(0.95,0.14,0.1),c:0xffc22e,m:wlMat(0,-0.36,-0.33)});
  o.ram=new THREE.InstancedMesh(kitMerge(q),o.metal,4);o.ram.castShadow=true;o.ram.frustumCulled=false;o.ram.raycast=no;o.grip=0;
  /* green guide lights */
  o.gl=[];for(var i=0;i<2;i++){var g=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),new THREE.MeshBasicMaterial({color:0x5dff86,toneMapped:false}));g.add(mkGlow(0x7dff9a,3.4,0.6));o.gl.push(g);}
  o.eg=[mkGlow(0x58d8ff,4.6,0.75),mkGlow(0x58d8ff,4.6,0.75)];
  return o;
}
function buildShip(){
  var i,sg,K0=wlShip||(wlShip=wlShipKit());
  for(i=shipG.children.length-1;i>=0;i--){var c=shipG.children[i];shipG.remove(c);if(c.userData.own)c.geometry.dispose();}
  var RI=D.r+0.9,WT=1.3,RO=RI+WT,Rm=RI+WT/2,ga=Math.asin(Math.min(0.93,(D.r+0.75)/RI));
  SH.ri=RI;SH.r=RO;SH.walls=[];SH.I=SH.m*RO*RO*0.5;
  var HH=2.6+D.r*0.5,HT=1+HH/2; /* hull height, centred on the layer everything floats in */
  var KD=[0.55,0.5,0],KW=[0.38,0.2,0],KP=[0.42,0.15,0],WH=0xc6ccd8,OR=0xe8601c,DK=0x343a48,b=-(RO+1.6),k,a,M=[],L=[],T=[],own=function(g,m,sh){var o=new THREE.Mesh(g,m);o.userData.own=true;o.castShadow=o.receiveShadow=!!sh;shipG.add(o);return o;};
  function add(g,col,x,y,z,ry,rx,rz,k){M.push({g:g,c:col,m:wlMat(x,y,z,rx,ry,rz),k:k||(col===DK?KD:col===WH||col===0x8d96aa?KW:KP)});}
  function lit(g,col,x,y,z,ry,rx){L.push({g:g,c:col,m:wlMat(x,y,z,rx,ry)});}
  /* the hull is a thick arc, open in front (angle measured from +z, towards the rock) */
  var sh=new THREE.Shape(),p0=Math.PI/2-ga,p1=ga-Math.PI*1.5;
  sh.moveTo(RO*Math.cos(p0),RO*Math.sin(p0));
  sh.absarc(0,0,RO,p0,p1,true);
  sh.lineTo(RI*Math.cos(p1),RI*Math.sin(p1));
  sh.absarc(0,0,RI,p1,p0,false);
  sh.closePath();
  var hg=new THREE.ExtrudeGeometry(sh,{depth:HH,bevelEnabled:true,bevelSize:0.14,bevelThickness:0.2,bevelSegments:2,curveSegments:32});
  M.push({g:hg.rotateX(Math.PI/2),c:WH,m:wlMat(0,HT,0)});
  /* painted skins, inside and out */
  var arcL=Math.PI*2-2*ga-0.1;
  T.push({g:new THREE.CylinderGeometry(RI-0.165,RI-0.165,HH-0.05,48,1,true,ga+0.05,arcL),uv:[0,1-200/512,1,1],m:wlMat(0,1,0)});
  T[0].g.scale(1,1,1);wlFlip(T[0].g);
  T.push({g:new THREE.CylinderGeometry(RO+0.165,RO+0.165,HH-0.05,48,1,true,ga+0.05,arcL),uv:[0,1-399/512,1,1-205/512],m:wlMat(0,1,0)});
  /* a raised coaming round the top, broken by hatches, with a lit line along its inner edge */
  var span=Math.PI*2-2*ga-0.5,nr=9,st=[2/1024,2/512,248/1024,106/512];
  for(k=0;k<nr;k++){a=ga+0.25+span*k/(nr-1);
    add(shBox(0.42,HH+0.5,0.5),k%2?DK:OR,(RO+0.2)*Math.sin(a),1,(RO+0.2)*Math.cos(a),a);
    add(shBox(0.5,0.26,WT+0.5),k%2?DK:OR,Rm*Math.sin(a),HT+0.24,Rm*Math.cos(a),a);
    if(k<nr-1){a+=span/(nr-1)/2;var w0=Rm*span/(nr-1)*0.56;
      add(shBox(w0,0.2,WT*0.62),k%3===1?0x6d7890:0x8a93a8,Rm*Math.sin(a),HT+0.24,Rm*Math.cos(a),a);
      if(k%3===1)for(i=-1;i<=1;i++)add(shBox(w0*0.8,0.08,0.1),DK,(Rm+i*0.24)*Math.sin(a),HT+0.37,(Rm+i*0.24)*Math.cos(a),a);
      lit(new THREE.BoxGeometry(w0,0.1,0.08),0x7fe8ff,(RI-0.15)*Math.sin(a),HT+0.16,(RI-0.15)*Math.cos(a),a);
      add(new THREE.CylinderGeometry(0.38,0.38,0.14,14).rotateX(Math.PI/2),DK,(RO+0.2)*Math.sin(a),1.62,(RO+0.2)*Math.cos(a),a);
      lit(new THREE.CylinderGeometry(0.25,0.25,0.16,12).rotateX(Math.PI/2),0xffd48a,(RO+0.22)*Math.sin(a),1.62,(RO+0.22)*Math.cos(a),a);}}
  /* bridge tower, dish, fins and engines behind */
  /* the stern: a chamfered engine block with ribs, side tanks, a radiator deck and pipes running forward into the hull */
  add(kitBox(3.5,HH*0.78,3.3,0.28,2),WH,0,1,b);add(shBox(3.7,0.24,3.5),DK,0,1+HH*0.40,b);add(shBox(3.66,0.34,3.4),OR,0,1-HH*0.1,b);add(shBox(3.7,0.1,3.44),DK,0,1-HH*0.1-0.22,b);
  for(sg=-1;sg<=1;sg+=2){
    for(k=0;k<3;k++)add(shBox(0.16,HH*0.62,0.34),DK,sg*1.78,1,b-1.0+k*1.0);
    add(kitLathe([[0.001,-1.15],[0.3,-1.08],[0.46,-0.86],[0.46,0.86],[0.3,1.08],[0.001,1.15]],14),0xd9dde6,sg*2.12,1-HH*0.27,b-0.1,0,Math.PI/2);
    add(new THREE.CylinderGeometry(0.475,0.475,0.2,14,1,true),OR,sg*2.12,1-HH*0.27,b+0.35,0,Math.PI/2);add(new THREE.CylinderGeometry(0.475,0.475,0.08,14,1,true),DK,sg*2.12,1-HH*0.27,b-0.7,0,Math.PI/2);
    M.push({g:kitTube([[sg*1.1,HT-0.2,b+1.2],[sg*1.5,HT+0.25,b+1.7],[sg*2.0,HT+0.3,b+2.3],[sg*2.4,HT-0.05,b+2.9]],0.11,10,7),c:0x8f98aa,k:KM.steel});
    M.push({g:kitTube([[sg*0.8,HT-0.2,b+1.2],[sg*1.1,HT+0.2,b+1.75],[sg*1.5,HT+0.24,b+2.2],[sg*1.8,HT-0.05,b+2.7]],0.07,10,6),c:0xd98a2a,k:KM.steel});
  }
  for(k=0;k<6;k++)add(shBox(0.9,0.36,0.07),0xaab2c0,-1.15,1+HH*0.40+0.28,b-1.35+k*0.2,0,0,0,KM.steel);for(k=0;k<6;k++)add(shBox(0.9,0.36,0.07),0xaab2c0,1.15,1+HH*0.40+0.28,b-1.35+k*0.2,0,0,0,KM.steel);
  add(shBox(0.7,0.3,0.6),DK,1.25,1+HH*0.40+0.25,b+1.0);lit(new THREE.BoxGeometry(0.44,0.06,0.02),0x7fe8ff,1.25,1+HH*0.40+0.3,b+1.31);
  add(new THREE.CylinderGeometry(1.15,1.75,1.9,20),WH,0,HT+0.7,b,Math.PI/12);
  lit(new THREE.CylinderGeometry(1.34,1.28,0.44,12,1),0xffd890,0,HT+1.5,b,Math.PI/12);
  for(k=0;k<12;k++){a=k*Math.PI/6;add(shBox(0.1,0.5,0.1),DK,1.33*Math.sin(a),HT+1.5,b+1.33*Math.cos(a),a);}
  add(new THREE.CylinderGeometry(1.0,1.5,0.5,20),OR,0,HT+1.96,b,Math.PI/12);add(new THREE.CylinderGeometry(0.4,1.0,0.35,20),OR,0,HT+2.38,b,Math.PI/12);
  add(new THREE.CylinderGeometry(0.04,0.07,2.0,5),DK,0.3,HT+3.4,b);lit(new THREE.SphereGeometry(0.16,8,6),0xff5a4a,0.3,HT+4.4,b);
  add(new THREE.SphereGeometry(0.62,12,5,0,Math.PI*2,0,1.1),0xcfd6e4,-1.35,HT+1.2,b+0.3,0.5,2.1);add(new THREE.CylinderGeometry(0.09,0.12,1.0,6),DK,-1.35,HT+0.5,b+0.2);
  for(sg=-1;sg<=1;sg+=2){
    add(shBox(3.2,0.26,2.0),OR,sg*2.9,1.2,b-0.5,0,0,sg*0.42);add(shBox(0.4,0.5,2.3),DK,sg*4.35,1.2+0.66,b-0.5,0,0,sg*0.42);
    lit(new THREE.SphereGeometry(0.13,8,6),sg>0?0x5dff86:0xff5a4a,sg*4.4,2.2,b+0.75);
    add(kitLathe([[0.55,-0.9],[0.78,-0.8],[0.80,-0.3],[0.70,-0.2],[0.80,-0.1],[0.70,0.0],[0.80,0.1],[0.70,0.2],[0.80,0.3],[0.74,0.85]],16).rotateX(Math.PI/2),0x7a8398,sg*1.35,0.9,b-1.9);add(kitLathe([[0.99,-0.45],[1.05,-0.45],[0.98,-0.1],[0.78,0.3],[0.72,0.45],[0.60,0.45],[0.72,0.25],[0.90,-0.1],[0.99,-0.45]],18).rotateX(Math.PI/2),0x9aa2b2,sg*1.35,0.9,b-3.1,0,0,0,KM.steel);
    lit(new THREE.CircleGeometry(0.72,16),0x9fe6ff,sg*1.35,0.9,b-2.95,Math.PI);
    var eg=K0.eg[(sg+1)/2];eg.position.set(sg*1.35,0.9,b-3.8);shipG.add(eg);
  }
  /* the name, on a board above the back wall, facing the crew */
  var nw=Math.min(4.6,RI*1.35),nh=nw*108/512;
  T.push({g:new THREE.PlaneGeometry(nw,nh),uv:[256/1024,0,768/1024,108/512],m:wlMat(0,HT+0.42+nh/2,-(RI+0.05),-0.12)});
  add(shBox(nw+0.24,nh+0.2,0.16),DK,0,HT+0.42+nh/2,-(RI+0.16),0,-0.12);
  for(sg=-1;sg<=1;sg+=2)add(shBox(0.16,0.7,0.16),DK,sg*nw*0.36,HT+0.2,-(RI+0.2));
  /* jaws on the lips of the port: striped faces, heavy orange shoulders, a hinge pin and a claw that flares away from the opening */
  portLights=[];
  for(sg=-1;sg<=1;sg+=2){
    var th=sg*(ga+0.02),lx=Rm*Math.sin(th),lz=Rm*Math.cos(th),mm=wlMat(lx,1,lz,0,th),add2=function(g,col,x,y,z,rx,ry,rz){M.push({g:g,c:col,m:mm.clone().multiply(wlMat(x,y,z,rx,ry,rz))});};
    add2(shBox(WT+0.35,HH+0.5,0.5),OR,0,0,0);
    for(k=-1;k<=1;k+=2){add2(shBox(WT+0.6,0.42,0.86),DK,0,k*(HH/2+0.16),0);add2(shBox(WT+0.2,0.16,0.6),OR,0,k*(HH/2+0.42),0);add2(new THREE.CylinderGeometry(0.17,0.17,0.3,10),0xc4ccda,sg*0.4,k*(HH/2+0.5),0.1);
      add2(shBox(0.34,0.5,1.25),OR,sg*(WT/2+0.34),k*HH*0.29,0.42,0,sg*0.5);add2(shBox(0.4,0.56,0.3),DK,sg*(WT/2+0.65),k*HH*0.29,1.0,0,sg*0.5);}
    add2(new THREE.CylinderGeometry(0.15,0.15,HH,8),0xc4ccda,sg*(WT/2+0.16),0,0.2);
    /* the stripes face out of the port, square to the crew */
    T.push({g:new THREE.PlaneGeometry(HH-0.1,WT+0.2).rotateZ(Math.PI/2),uv:st,m:mm.clone().multiply(wlMat(0,0,0.262))});
    T.push({g:new THREE.PlaneGeometry(HH-0.1,0.46).rotateZ(Math.PI/2).rotateY(-sg*Math.PI/2),uv:[st[0],st[1],st[2],0.09],m:mm.clone().multiply(wlMat(-sg*(WT/2+0.182),0,0))});
    lit(new THREE.BoxGeometry(0.12,HH*0.86,0.12),0x59ff92,lx-sg*(WT/2+0.02)*Math.cos(th),1,lz+Math.abs(Math.sin(th))*(WT/2+0.02)+0.34,th);
    var gl=K0.gl[(sg+1)/2];gl.position.set(lx,HT+0.95,lz);shipG.add(gl);portLights.push(gl);
  }
  own(kitMerge(M),K0.metal,1);own(wlMerge(T),K0.paint,0).receiveShadow=true;own(wlMerge(L),K0.lit,0);
  K0.light.distance=RI*2.8;K0.light.position.set(0,2.6,0);shipG.add(K0.light);
  /* the floor of the port glows; it brightens as the diamond closes in */
  dockGlow=own(new THREE.CircleGeometry(RI-0.17,40),dockMat,0);dockGlow.rotation.x=-Math.PI/2;dockGlow.position.y=1-HH/2;dockGlow.raycast=function(){};
  /* approach lights lie flat under the play layer, fading as they leave the ship */
  var rw=Math.min(D.r*1.3,2.6),rl=8.5,z0=Rm*Math.cos(ga)+0.4,rg=new THREE.PlaneGeometry(rw,rl,1,6),pa=rg.attributes.position,co=new Float32Array(pa.count*3),uv=rg.attributes.uv;
  for(i=0;i<pa.count;i++){var f=Math.max(0,0.5-pa.getY(i)/rl);f=(1-f)*1.0;co[i*3]=0.15*f;co[i*3+1]=1.3*f;co[i*3+2]=0.5*f;uv.setY(i,uv.getY(i)*rl/rw*0.9);}
  rg.setAttribute('color',new THREE.BufferAttribute(co,3));var ru=own(rg,K0.run,0);ru.rotation.x=-Math.PI/2;ru.position.set(0,1-HH/2,z0+rl/2);ru.raycast=function(){};K0.strip=ru;
  K0.jz=b-3.1;
  K0.ram.scale.set(1,1,1);K0.grip=0;shipG.add(K0.ram);
  K0.HH=HH;wlShipSync(0);
  /* colliders: a chain of small circles along the arc, and the cabin */
  var arc=(Math.PI*2-2*ga)*Rm,n=Math.ceil(arc/0.8);
  for(i=0;i<=n;i++){var t2=ga+(Math.PI*2-2*ga)*i/n;SH.walls.push([Rm*Math.sin(t2),Rm*Math.cos(t2),WT/2+0.2]);}
  SH.walls.push([0,-(RO+1.1),2.0]);
}
/* turn a surface to face the other way */
function wlFlip(g){var ix=g.index.array,na=g.attributes.normal.array,i,q;for(i=0;i<ix.length;i+=3){q=ix[i];ix[i]=ix[i+1];ix[i+1]=q;}for(i=0;i<na.length;i++)na[i]=-na[i];}
/* called every frame: rams, approach lights and engines. The chevrons only light up once there is a diamond to bring home. */
function wlShipSync(dt){
  var K0=wlShip,i,near,o=wlObj;if(!K0)return;
  K0.grip+=((D.cap||state==='won'?1:0)-K0.grip)*Math.min(1,6*dt);
  for(i=0;i<4;i++){var a=[1.28,2.35,-2.35,-1.28][i],r=SH.ri-0.62-K0.grip*0.34;o.position.set(r*Math.sin(a),1,r*Math.cos(a));o.rotation.set(0,a,0);var s=0.55+D.r*0.16;o.scale.set(s,s,0.72);o.updateMatrix();K0.ram.setMatrixAt(i,o.matrix);}
  K0.ram.instanceMatrix.needsUpdate=true;
  near=!D.lock&&!D.cap&&state==='play'&&!D.falling?1:0;
  K0.run.opacity+=((near?0.85:0)-K0.run.opacity)*Math.min(1,3*dt);K0.strip.visible=K0.run.opacity>0.02;
  if(!CALM)K0.runT.offset.y=(K0.runT.offset.y+dt*0.9)%1;
  var fl=0.85+0.1*Math.sin(camClock*31)+0.06*Math.sin(camClock*47),v=Math.min(1,Math.hypot(SH.vx,SH.vz)/4);
  if(shipG.parent){shipG.updateMatrix();jetD.set(0,0,-1).applyQuaternion(shipG.quaternion);for(i=0;i<2;i++){jetP.set(i?1.35:-1.35,0.9,K0.jz).applyMatrix4(shipG.matrix);setJet(6+i,jetP,jetD,0.66,fl*(2.6+2.2*v),0.16,0.55,1.0);}}
  jets.instanceMatrix.needsUpdate=jets.userData.c.needsUpdate=true;for(i=0;i<2;i++)K0.eg[i].material.opacity=0.34*fl+0.15*v;
}

var jetP=new THREE.Vector3(),jetD=new THREE.Vector3();
function shBox(w,h,d){var m=Math.min(w,h,d);return m>0.2?kitBox(w,h,d,Math.min(0.07,m*0.25)):new THREE.BoxGeometry(w,h,d);}
