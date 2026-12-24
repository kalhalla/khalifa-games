/* the ship: a C-shaped cradle. Haul the diamond in through the open port, facing the rock, to dock */
var SH={x:0,z:-14,hx:0,hz:-14,vx:0,vz:0,ang:0,av:0,m:35,I:600,r:4.6,ri:3.4,walls:[],nx:0,nz:0,nang:0,nvx:0,nvz:0,nav:0,nat:0},shipFx=0;
var shipG=new THREE.Group(),dockGlow,dockMat,portLights=[];
W.add(shipG);
function buildShip(){
  var i,sg;
  while(shipG.children.length){var c=shipG.children[0];shipG.remove(c);if(c.geometry)c.geometry.dispose();}
  var RI=D.r+0.9,WT=1.3,RO=RI+WT,Rm=RI+WT/2,ga=Math.asin(Math.min(0.93,(D.r+0.75)/RI));
  SH.ri=RI;SH.r=RO;SH.walls=[];SH.I=SH.m*RO*RO*0.5;
  var white=new THREE.MeshStandardMaterial({color:0x9aa0b2,roughness:0.5,metalness:0.35,envMap:ENV,envMapIntensity:0.7}),orange=new THREE.MeshStandardMaterial({color:0xe05a1e,flatShading:true,roughness:0.55,metalness:0.1,envMap:ENV,envMapIntensity:0.5}),dark=new THREE.MeshStandardMaterial({color:0x23272f,flatShading:true,roughness:0.6,metalness:0.4,envMap:ENV});
  var HH=2.6+D.r*0.5,HT=1+HH/2; /* hull height, centred on the layer everything floats in */
  /* the hull is a thick arc, open in front (angle measured from +z, towards the rock) */
  var sh=new THREE.Shape(),p0=Math.PI/2-ga,p1=ga-Math.PI*1.5;
  sh.moveTo(RO*Math.cos(p0),RO*Math.sin(p0));
  sh.absarc(0,0,RO,p0,p1,true);
  sh.lineTo(RI*Math.cos(p1),RI*Math.sin(p1));
  sh.absarc(0,0,RI,p1,p0,false);
  sh.closePath();
  var hg=new THREE.ExtrudeGeometry(sh,{depth:HH,bevelEnabled:true,bevelSize:0.14,bevelThickness:0.2,bevelSegments:2,curveSegments:32});
  hg.rotateX(Math.PI/2);
  var hull=new THREE.Mesh(hg,white);hull.position.y=HT;hull.castShadow=true;hull.receiveShadow=true;shipG.add(hull);
  function add(g,m,x,y,z,ry,rx){var o=new THREE.Mesh(g,m);o.position.set(x,y,z);if(ry)o.rotation.y=ry;if(rx)o.rotation.x=rx;o.castShadow=true;o.receiveShadow=true;shipG.add(o);return o;}
  var lit=new THREE.MeshBasicMaterial({color:0xffdf9a}),cyan=new THREE.MeshBasicMaterial({color:0x7fe8ff}),b=-(RO+1.6),k,a;
  /* ribs round the outside, a dark band, and portholes between them */
  var span=Math.PI*2-2*ga-0.5,nr=9;
  for(k=0;k<nr;k++){a=ga+0.25+span*k/(nr-1);add(new THREE.BoxGeometry(0.42,HH+0.75,0.5),k%2?dark:orange,(RO+0.12)*Math.sin(a),1,(RO+0.12)*Math.cos(a),a);
    if(k<nr-1){a+=span/(nr-1)/2;add(new THREE.CylinderGeometry(0.26,0.26,0.12,12).rotateX(Math.PI/2),lit,(RO+0.12)*Math.sin(a),1.35,(RO+0.12)*Math.cos(a),a).castShadow=false;}}
  /* light strips inside the cradle, so the port reads as a lit room you haul into */
  for(k=0;k<5;k++){a=Math.PI-1.5+k*0.75;var st=add(new THREE.BoxGeometry(0.16,HH*0.7,0.1),cyan,(RI-0.08)*Math.sin(a),1,(RI-0.08)*Math.cos(a),a);st.castShadow=false;}
  /* bridge tower, fins and engines behind */
  add(new THREE.BoxGeometry(3.6,HH*0.8,3.4),white,0,1,b);
  add(new THREE.CylinderGeometry(1.15,1.7,1.7,8),white,0,HT+0.6,b,Math.PI/8);
  add(new THREE.CylinderGeometry(1.32,1.32,0.42,8,1),lit,0,HT+1.0,b,Math.PI/8).castShadow=false;
  add(new THREE.CylinderGeometry(0.55,1.35,0.7,8),orange,0,HT+1.75,b,Math.PI/8);
  add(new THREE.CylinderGeometry(0.04,0.07,2.2,5),dark,0.3,HT+3.0,b);
  var lamp=new THREE.Mesh(new THREE.SphereGeometry(0.16,8,6),new THREE.MeshBasicMaterial({color:0xff5a4a}));lamp.position.set(0.3,HT+4.1,b);shipG.add(lamp);
  for(sg=-1;sg<=1;sg+=2){
    var fn=add(new THREE.BoxGeometry(3.2,0.28,2.0),orange,sg*2.9,1.2,b-0.5);fn.rotation.z=sg*0.42;
    add(new THREE.CylinderGeometry(0.75,0.95,2.6,12).rotateX(Math.PI/2),dark,sg*1.35,0.9,b-2.3);
    var eg=add(new THREE.CircleGeometry(0.72,16),cyan,sg*1.35,0.9,b-3.62,Math.PI);eg.castShadow=false;
  }
  var ll=new THREE.PointLight(0x9ff0ff,0.9,RI*2.6,1.6);ll.position.set(0,2.6,0);shipG.add(ll);
  /* orange jaws on the lips of the port, and green guide lights */
  portLights=[];
  for(sg=-1;sg<=1;sg+=2){
    var th=sg*(ga+0.02),lx=Rm*Math.sin(th),lz=Rm*Math.cos(th);
    add(new THREE.BoxGeometry(WT+0.35,HH+0.7,0.6),orange,lx,1,lz,th);
    var gl=new THREE.Mesh(new THREE.SphereGeometry(0.3,10,8),new THREE.MeshBasicMaterial({color:0x5dff86,toneMapped:false}));gl.position.set(lx,HT+0.75,lz);gl.add(mkGlow(0x7dff9a,3.2,0.55));shipG.add(gl);portLights.push(gl);
  }
  /* the floor of the port glows; it brightens as the diamond closes in */
  dockMat=new THREE.MeshBasicMaterial({color:0x7dff9a,transparent:true,opacity:0.2,side:THREE.DoubleSide,depthWrite:false});
  dockGlow=new THREE.Mesh(new THREE.CircleGeometry(RI-0.15,40),dockMat);dockGlow.rotation.x=-Math.PI/2;dockGlow.position.y=1-HH/2;shipG.add(dockGlow);
  var rim=new THREE.Mesh(new THREE.RingGeometry(RI-0.4,RI-0.15,48),new THREE.MeshBasicMaterial({color:0xffd54a,side:THREE.DoubleSide,transparent:true,opacity:0.8}));rim.rotation.x=-Math.PI/2;rim.position.y=1.02-HH/2;shipG.add(rim);
  /* colliders: a chain of small circles along the arc, and the cabin */
  var arc=(Math.PI*2-2*ga)*Rm,n=Math.ceil(arc/0.8);
  for(i=0;i<=n;i++){var t2=ga+(Math.PI*2-2*ga)*i/n;SH.walls.push([Rm*Math.sin(t2),Rm*Math.cos(t2),WT/2+0.2]);}
  SH.walls.push([0,-(RO+1.1),2.0]);
}
