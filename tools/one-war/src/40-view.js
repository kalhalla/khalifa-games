/* ---------- Mars ----------
   The look comes from Mars Wars (one-war/mars.js): inked shapes, one low sun, real cliffs, the Mars Fleet, its explosions.
   The rules count in their own units; one of those is 3 metres here, and z=-11 is the middle of the field. */
var T3=MARS.T,U3=3,Z0=11,R=new T3.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'}),SC=new T3.Scene(),cam=new T3.PerspectiveCamera(34,1,6,900);
document.body.insertBefore(R.domElement,document.body.firstChild);var CV=R.domElement;
var paper=MARS.ink(R,SC,cam);paper.env.clip.value.set(6,900);paper.env.fade.value.set(260,620);
function at(x,z,h){var X=x*U3,Z=(z+Z0)*U3;return new T3.Vector3(X,MARS.groundAt(X,Z)+(h||0)*U3,Z);}
function hex(c){return new T3.Color().setHex(c,T3.LinearSRGBColorSpace);}
var MT=paper.paint(),SAND=paper.paint(3);
/* the field: two roads winding between cliffs to a walled yard */
(function(){var up=function(L){return L.map(function(p){return [-(p[1]+Z0)*U3,-p[0]*U3];});},q=7;function r(){q=(q*16807)%2147483647;return q/2147483647;}
  /* the two in the middle are the ones the rules know about; the rest close the field in */
  var rocks=OW.ROCKS.concat([[-24.5,-36,4],[-23.6,-18,3],[-24.8,-2,3.6],[-24,14,3.4],[24.6,-32,3.8],[23.8,-13,3.2],[24.8,4,3.8],[24,17,3],[-19.6,-43,2.6],[19.8,-42,3],[2,-47,3],[-3.4,-46,2]]).map(function(k){return [-(k[1]+Z0)*U3,-k[0]*U3,k[2]*U3-1,k[0]*k[0]<4&&k[1]>-40?7:9+r()*7];});
  rocks.forEach(function(k){MARS.MESAS.push([k[0],k[1],k[2],0]);});
  var road=function(n){var P=OW.ROAD[n],s=n==='L'?-1:1;return up([[s*17,-72],[s*12.5,-54]].concat(P,[[s*9,14]]));};
  var P={rim:4,rimH:14,look:{dune:.3,dir:.4,wash:[.8,.56,.4],stone:.6},rocks:rocks,roads:[road('L'),road('R'),up([[-15,17.2],[0,17.4],[15,17]]),up([[-7.8,-2],[0,-3.4],[7.8,-2]]),up([[-11,-33],[-4,-37],[4,-36.5],[11,-33]])],roadW:[9,9,5,4,4],pads:OW.PADS.slice(1).map(function(p){return up([p])[0].concat(4.5);}).concat([up([[OW.K.SX,OW.K.SZ]])[0].concat(8)]),craters:[[46,3,6],[14,-36,5],[-6,30,5],[62,-20,4],[-14,-2,3.4],[80,24,6],[-2,-44,4]],channels:[],yards:[],build:[]};
  SC.add(MARS.buildTerrain(SAND,P));
  var t=new T3.CanvasTexture(MARS.paintGround(P,0));t.flipY=false;t.premultiplyAlpha=true;t.anisotropy=4;SAND.uniforms.paintMap.value=t;SAND.uniforms.paintArea.value.set(MARS.F.W/2+MARS.MARGIN,MARS.F.H/2+MARS.MARGIN,1,0);
  /* the colony behind the wall, and odds and ends along the cliffs */
  var kit=MARS.createKit(311),L=[],m=new T3.Matrix4();
  function stand(g,x,z,a,s){m.makeRotationY(a).scale(new T3.Vector3(s||1,s||1,s||1)).setPosition(at(x,z));g.applyMatrix4(m);L.push(g);}
  stand(kit.make('dome',5),-10.5,24.4,.3);stand(kit.make('hall',9),0,25,0);stand(kit.make('tanks',3),12,24.4,.1,.9);stand(kit.make('array',4),-17.6,19.4,.6,.9);stand(kit.make('mast',2),17.4,20.6,.4);stand(kit.make('shack',4),-15.6,15.6,.5,.8);stand(kit.make('stack',5),15.8,15.4,1.5,.7);
  stand(kit.make('stack',8),-20.6,-12,1.4,.9);stand(kit.make('pump',2),20.2,-20,.7);stand(kit.make('rover',6),-20.4,-27,.8);stand(kit.make('shack',7),20.4,-3,-1.2);stand(kit.make('drill',3),20.6,-37,.4,.9);stand(kit.make('turbine',2),-20.6,6,.2);stand(kit.make('house',3),20.8,10,-1.4,.9);stand(kit.make('statue',3),-20.2,-37.5,1,.9);
  [[-2.4,-25],[2.6,-24.4],[-17.4,-17],[17.6,-15.4],[-6,-33.6],[6.2,-39],[-17,1.5],[17.2,3],[-1.8,-7.6],[7.4,9.8],[-14.4,8.6],[14.6,8.8],[-16.8,-34],[16.6,-33.6],[-7.6,9.6],[0,-40.4]].forEach(function(p,i){stand(i%2?kit.lamp():kit.prop(),p[0],p[1],i*1.3,i%2?1:.8);});
  L=L.map(function(g){var o=new T3.BufferGeometry();['position','normal','color'].forEach(function(k){o.setAttribute(k,g.attributes[k]);});return o;});
  var b=new T3.Mesh(MARS.mergeGeometries(L),MT);b.layers.enable(1);SC.add(b);})();
var F3=MARS.createFx(SC,MARS.groundAt),boom=MARS.createBoom(SC,MARS.groundAt,paper,F3),fleet=MARS.openFleet(),cars=MARS.createVehicles(SC,paper,fleet);
var UID={};fleet.units.forEach(function(u,i){UID[u.id]=i;});
/* our own boxes in the same ink: crates, wall, parachute */
function boxes(L){var G=L.map(function(b){var g=(b[7]?new T3.ConeGeometry(.5,1,8,1,true):new T3.BoxGeometry(1,1,1)).toNonIndexed(),c=new T3.Color(b[6]),a=[],i;for(i=0;i<g.attributes.position.count;i++)a.push(c.r,c.g,c.b);g.deleteAttribute('uv');g.setAttribute('color',new T3.Float32BufferAttribute(a,3));g.scale(b[3],b[4],b[5]);g.translate(b[0],b[1],b[2]);return g;});return MARS.mergeGeometries(L.length?G:[]);}
function solid(g){var m=new T3.Mesh(g,MT);m.layers.enable(1);m.frustumCulled=false;return m;}
function crateG(c){var L=[[0,1.7,0,4,3.4,4,c]];[-1.85,1.85].forEach(function(x){[-1.85,1.85].forEach(function(z){L.push([x,1.7,z,.6,3.7,.6,0x4a3d49]);});L.push([x,1.7,0,.5,.7,3.4,0xf4e6cc]);L.push([0,1.7,x,3.4,.7,.5,0xf4e6cc]);});L.push([0,3.5,0,1.7,.2,1.7,0xf4e6cc]);return boxes(L);}
var CG={g:crateG(0xf5a623),m:crateG(0xf0663a)},chuteG=(function(){var g=boxes([[0,10,0,11,4,11,0xf6ead2,1]]);return g;})();
var WN=12,WX0=-16.8,WDX=3.055,wallM=[],ruinM=[],wallUp=[];for(var wi=0;wi<WN;wi++){var wx=WX0+wi*WDX,wp=at(wx,OW.K.WALL+.55),wg=solid(boxes([[0,1.6,0,8.8,3.6,2,0xe6d8c2],[0,3.6,0,9.1,.6,2.6,0xfff0d6],[0,3.95,0,9.1,.2,.7,0xe0503a],[-3.1,2,-1.1,1,3,.5,0x4a3d49],[3.1,2,-1.1,1,3,.5,0x4a3d49],[0,2.2,-1.1,2.6,1.1,.4,wi%2?0x1fa08c:0xe0503a],[-4,4.4,0,.5,1.2,.5,0xffc04a]])),rg=solid(boxes([[-2.4,.5,.4,2.6,1.3,1.8,0xb9a58c],[.6,.35,-.6,2,.9,1.6,0x8a7566],[2.8,.6,.3,1.8,1.5,1.4,0xc9b79c],[-.6,.3,1.6,1.4,.7,1,0x4a3d49]]));wg.position.copy(wp);rg.position.copy(wp);rg.visible=false;SC.add(wg);SC.add(rg);wallM.push(wg);ruinM.push(rg);wallUp.push(true);}
/* things drawn on the ground and thin bars, one draw call a kind */
var RGm=new T3.RingGeometry(.84,1,40).rotateX(-Math.PI/2),DCm=new T3.CircleGeometry(1,32).rotateX(-Math.PI/2),BXm=new T3.BoxGeometry(1,1,1),TRm=new T3.CircleGeometry(1,3).rotateX(-Math.PI/2).rotateY(Math.PI/2);
function pool(g,n,op){var m=new T3.InstancedMesh(g,new T3.MeshBasicMaterial({color:0xffffff,transparent:op<1,opacity:op,depthWrite:false}),n);m.frustumCulled=false;m.count=0;m.setColorAt(0,hex(0));m.renderOrder=5;SC.add(m);return m;}
var PR=pool(RGm,120,.95),PD=pool(DCm,90,.34),PB=pool(BXm,160,1),PT=pool(TRm,12,1),M4=new T3.Matrix4(),QT=new T3.Quaternion(),SV=new T3.Vector3(),EU=new T3.Euler();
function put(P,p,sx,sy,sz,c,q){if(P.count>=P.instanceMatrix.count)return;M4.compose(p,q||QT.identity(),SV.set(sx,sy,sz));P.setMatrixAt(P.count,M4);P.setColorAt(P.count,hex(c));P.count++;}
function ring(x,z,r,c,h){put(PR,at(x,z,h||.09),r*U3,1,r*U3,c);}
function disc(x,z,r,c,h){put(PD,at(x,z,h||.07),r*U3,1,r*U3,c);}
var DR=new T3.Vector3(),ZA=new T3.Vector3(0,0,1),QB=new T3.Quaternion();
function bar(a,b,w,c){DR.subVectors(b,a);var l=DR.length();if(l<.01)return;QB.setFromUnitVectors(ZA,DR.multiplyScalar(1/l));put(PB,a.clone().add(b).multiplyScalar(.5),w,w,l,c,QB);}
function label(t,col,s,x,z,rot){var c=document.createElement('canvas');c.width=c.height=128;var g=c.getContext('2d');g.font='900 '+(t.length>4?33:t.length>2?44:96)+'px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=t.length>2?5:10;g.strokeStyle='#241619';g.strokeText(t,64,68);g.fillStyle=col;g.fillText(t,64,68);
  var X=new T3.CanvasTexture(c),m=new T3.Mesh(new T3.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({map:X,transparent:true,depthWrite:false}));m.scale.set(s*U3,1,s*U3);m.position.copy(at(x,z,.13));m.renderOrder=6;SC.add(m);return m;}
var padL=[null];for(var pi=1;pi<OW.PADS.length;pi++)padL.push(label(String(pi),'#fff6e0',2.8,OW.PADS[pi][0],OW.PADS[pi][1]));
label('SCRAP','#ffc83d',3.6,OW.K.SX,OW.K.SZ+.2);label('LEFT','#fff6e0',6,-11,-38);label('RIGHT','#fff6e0',6,11,-38);
/* a machine: heading a is the way it walks, aim the way its guns point */
var MX=new T3.Matrix4(),MR=new T3.Matrix4(),ONE=[1,1,1],DEAD=[.16,.14,.15];
function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a));}
function machine(id,team,p,a,s,o){MX.makeRotationFromEuler(EU.set(o.rx||0,a+Math.PI,o.rz||0,'YXZ')).scale(SV.set(s*(1+(o.sq||0)*.45),s*(1-(o.sq||0)),s*(1+(o.sq||0)*.45))).setPosition(p);cars.put(UID[id],team,MX,{moving:!!o.moving,phase:o.phase||0,action:o.act===undefined?-1:o.act,yaw:o.yaw||0,tone:o.age===undefined?ONE:DEAD,flash:o.flash||0,dist:LK.d,id:o.id||0,age:o.age,place:o.place||null});}
/* a wreck's loose parts lie scattered beside it */
function scatter(id){return function(k,m){if(!k)return;var h=Math.sin(id*12.9+k*78.2)*43758.5,a=h-Math.floor(h);m.elements[12]+=(a-.5)*3.2;m.elements[14]+=((a*7.3)%1-.5)*3.2;m.elements[13]=Math.max(.4,m.elements[13]*.35);};}
var VT=0,VM={},shells=[],rings=[],towP=[{x:0,z:14},{x:0,z:14},{x:0,z:14}],shake=0,bgA=Math.PI,bgK=9;
function clearView(){for(var k in VM)if(VM[k].m)SC.remove(VM[k].m);VM={};shells=[];rings=[];boom.clear();trN=0;TR.count=0;SQ=LP=LR=0;oldS='ok';shake=punch=0;for(var i=0;i<WN;i++){wallUp[i]=true;wallM[i].visible=true;ruinM[i].visible=false;}}
function burst(kind,x,z,h,k){boom.burst({kind:kind,t:VT,p:at(x,z,h),k:k,seed:(Math.random()*1e4)|0,dir:null});}
/* events from the rules, on both phones */
function blast2(kind,x,z,h,k,dir){boom.burst({kind:kind,t:VT,p:at(x,z,h),k:k*(1+FAR*.8),seed:(Math.random()*1e4)|0,dir:dir||null});}
/* a shell in flight: a glowing slug with a trail of smoke that stays behind it. w thickness in metres, id the raider it follows */
var FAR=0;
function shoot(a,b,t0,t1,h,w,o){shells.push({a:a,b:b,t0:t0,t1:t1,h:h,w:w,id:o&&o.id||0,hot:o&&o.hot,no:o&&o.no,u:0,fy:o&&o.fy||.8});}
function along(p,u,v){v.copy(p.a).lerp(p.b,u);v.y+=p.h*4*u*(1-u);return v;}
function flyShells(){for(var i=shells.length-1;i>=0;i--){var p=shells[i],e,u,L,n,j,w;if(VT<p.t0)continue;if(p.id&&(e=OW.byId(G.E,p.id)))p.b.copy(at(e.x,e.z,p.fy));
    u=Math.min(1,(VT-p.t0)/(p.t1-p.t0));w=p.w*(1+FAR*1.1);
    if(!p.no){L=p.a.distanceTo(p.b)+p.h*1.6;n=Math.min(40,Math.ceil((u-p.u)*L/(w*1.15*(QL<1?1.8:1))));for(j=1;j<=n;j++){var q=p.u+(u-p.u)*j/n;along(p,q,SA);boom.puff(p.t0+q*(p.t1-p.t0),SA.x,SA.y,SA.z,w*1.5,p.h>9?2.6:1.9,.13);}}
    p.u=u;if(VT>=p.t1){shells.splice(i,1);continue;}
    along(p,u,SA);along(p,Math.min(1,u+.02),SB).sub(SA).normalize();if(p.no)F3.fx(F3.ball,0x3a3036,SA,w*.5,w*.5,w*1.5,SB);else F3.shell(SA,SB,w*2.3,p.hot);}}
var SA=new T3.Vector3(),SB=new T3.Vector3();
function heard(x,z){return role==='C'?1:OW.clamp(1.3-OW.hyp(x-G.drv.x,z-G.drv.z)/24,0,1);}
function playFx(f){var c=f[0],o,v;
  var q;if(c===1){o=OW.byId(G.O,f[1]);if(!o)return;o.a=Math.atan2(f[2]-o.x,f[3]-o.z);o.kick=VT;var gp=at(o.x+Math.sin(o.a)*1.1,o.z+Math.cos(o.a)*1.1,1.2);gp.y=3.4;var gd={x:Math.sin(o.a),z:Math.cos(o.a)};if(o.ty==='g'){boom.burst({kind:'gunfire',t:VT,p:gp,k:1.5*(1+FAR*.6),seed:o.id+VT*60|0,dir:gd});var ge=OW.byId(G.E,f[4]),gf=ge&&ge.ty==='f';shoot(gp,at(f[2],f[3],gf?6:2),VT,VT+(f[5]||.3),gf?1:2.4,.62,{id:f[4],fy:gf?6:2});play('shot',{x:o.x,z:o.z,v:.4});play('cannon',{x:o.x,z:o.z,v:.42,r:1.45,gap:.05});}else{boom.burst({kind:'gunfire',t:VT,p:gp,k:1.7,seed:o.id+VT*60|0,dir:gd});for(var q=0;q<4;q++)shoot(gp.clone(),at(f[2]+Math.random()*1.6-.8,f[3]+Math.random()*1.6-.8,0),VT+q*.07,VT+.84+q*.02,15,.6,{hot:1});play('rocket',{x:o.x,z:o.z,v:.75});}}
  else if(c===2){blast2('heavy',f[1],f[2],.1,f[3]>3.1?1.75:f[3]>2.6?1.5:1.7);boom.scar(at(f[1],f[2],.02),f[3]*2.7,(f[1]*7+f[2])|0);v=heard(f[1],f[2]);q=f[3]>3.1;play(q?'bomb':'blast',{x:f[1],z:f[2],v:q?1:.8,gap:.07});duck(q?.5:.25);shake=Math.min(1.3,shake+(q?.65:.5)*v);if(role==='D'&&OW.hyp(f[1]-G.drv.x,f[2]-G.drv.z)<8){freeze(.05);buzz(45);}}
  else if(c===3){blast2(f[3]?'air':'vehicle',f[1],f[2],f[3]?2:.8,f[3]?1.35:1.45);if(!f[3])boom.scar(at(f[1],f[2],.02),4.6,(f[1]*5+f[2])|0);play('wreck',{x:f[1],z:f[2],v:.85});shake=Math.min(1.3,shake+.22*heard(f[1],f[2]));}
  else if(c===17){blast2('strike',f[1],f[2],f[3]?2:.6,2.3);if(!f[3])boom.scar(at(f[1],f[2],.02),3.4,(f[1]*9+f[2])|0);v=heard(f[1],f[2]);play('blast',{x:f[1],z:f[2],v:.5,r:1.3,gap:.05});shake=Math.min(.7,Math.max(shake,shake+.09*v));}
  else if(c===4){rings.push({x:f[1],z:f[2],r:f[3],tl:f[4],t0:G.T,c:f[5]==='c'?0xffd24a:f[5]==='m'?0xffa84a:0xff3a1e});if(f[5]==='s'){bgA=Math.atan2(f[1]-OW.K.BGX,f[2]-OW.K.BGZ);bgK=VT;var bp=at(OW.K.BGX+Math.sin(bgA)*1.9,OW.K.BGZ+Math.cos(bgA)*1.9,2);bp.y=5;boom.burst({kind:'gunfire',t:VT,p:bp,k:2.6,seed:VT*60|0,dir:{x:Math.sin(bgA),z:Math.cos(bgA)}});shoot(bp,at(f[1],f[2],0),VT,VT+Math.max(.1,f[4]-G.T),17,1.05);play('cannon',{x:OW.K.BGX,z:OW.K.BGZ,v:role==='C'?.95:.8});duck(.35);punch=Math.max(punch,role==='C'?.5:.2);shake=Math.min(1.3,shake+(role==='C'?.34:.12));}if(f[5]==='b'){shoot(at(f[1],f[2]+1,12),at(f[1],f[2],0),VT+.1,VT+Math.max(.2,f[4]-G.T),0,1.1,{no:1});play('fall',{x:f[1],z:f[2],v:.45,gap:.3});}}
  else if(c===5){if(f[1]===OW.K.BGX&&f[2]===OW.K.BGZ)return;v=heard(f[1],f[2]);if(f[3]===1){burst('hit',f[1],f[2],.1,1.8);play('land',{x:f[1],z:f[2]});shake=Math.min(1.3,shake+.35*v);}else if(f[3]===2)play('grab',{x:f[1],z:f[2]});else if(f[3]===3){play('hook',{x:f[1],z:f[2]});if(role==='D')buzz(15);}else if(f[3]===4)play('unbolt',{x:f[1],z:f[2]});else{play('land',{x:f[1],z:f[2],v:.7});shake=Math.min(1.3,shake+.2*v);}}
  else if(c===6){if(f[3]>0){pop('+£'+f[3],f[1],f[2]);play('cash',{v:.8});}}
  else if(c===7){pop('WHEEE!',f[1],f[2]);play('fling',{x:f[1],z:f[2]});freeze(.07);if(role==='D'){buzz([30,30,70]);shake=1.2;}}
  else if(c===8){word('S','A flyer got away with a crate!');play('steal',{v:.9});}
  else if(c===9){if(f[1]===role&&f[2]!=='AAAH! PUT ME DOWN!')pop(f[2],role==='C'?0:G.drv.x,role==='C'?6:G.drv.z);else{word(f[1],f[2]);play('radio',{v:.8});}}
  else if(c===10){burst('hit',f[1],f[2],.2,1);play('plant',{x:f[1],z:f[2]});shake=Math.min(1.3,shake+.2*heard(f[1],f[2]));}
  else if(c===11){play('whiff',{x:f[1],z:f[2]});if(role==='D')punch=1;}
  else if(c===12){burst('hit',f[1],f[2],.8,.8);play('wall',{x:f[1],z:f[2],v:.75,gap:.12});q=Math.round((f[1]-WX0)/WDX);if(q>=0&&q<WN)wallS[q]=1;if(role==='C')shake=Math.max(shake,.15);alarm();}
  else if(c===14){word('S','Training done. Now the real thing.');play('cash');trainedNow();}
  else if(c===15)play('hook',{v:.6});
  else if(c===16){play('ram',{x:f[1],z:f[2]});burst('hit',f[1],f[2],1,2);freeze(.075);shake=Math.min(1.3,shake+.5*heard(f[1],f[2]));if(role==='D')buzz(30);}
  else if(c===13){word('S',role==='D'?'Your machine is down. Back in 4 seconds.':'The Driver is down for 4 seconds.');play('down',{v:.9});shake=Math.min(1.3,shake+.4);}}
var PV=new T3.Vector3(),W=1,H=1;
function toScr(x,y,z){PV.copy(at(x,z,y)).project(cam);return {x:(PV.x*.5+.5)*W,y:(-PV.y*.5+.5)*H};}
var RC=new T3.Raycaster(),GP=new T3.Plane(new T3.Vector3(0,1,0),0);
function toGround(px,py){RC.setFromCamera({x:px/W*2-1,y:-(py/H)*2+1},cam);var o=RC.ray.intersectPlane(GP,PV);return o?{x:o.x/U3,z:o.z/U3-Z0}:{x:0,z:0};}
/* fit the whole field between the top strip and the buttons, on any shape of screen */
function fitC(){var tz=0,d=300,i,j,top=1-2*82/H,bot=-1+2*104/H,C=[[-18.6,-42.5],[18.6,-42.5],[-18.6,22.4],[18.6,22.4]],P=1.08;
  for(i=0;i<50;i++){cam.position.set(0,Math.sin(P)*d,tz+Math.cos(P)*d);cam.lookAt(0,0,tz);cam.updateMatrixWorld();var xm=0,y0=9,y1=-9;for(j=0;j<4;j++){PV.set(C[j][0]*U3,0,(C[j][1]+Z0)*U3).project(cam);xm=Math.max(xm,Math.abs(PV.x));y0=Math.min(y0,PV.y);y1=Math.max(y1,PV.y);}
    d*=1+.6*(Math.max(xm/.99,(y1-y0)/(top-bot))-1);tz+=((top+bot)/2-(y0+y1)/2)*d*.3;}
  fitC.p=cam.position.clone();fitC.tz=tz;fitC.full=d;fitC.d=d;
  /* a sideways screen is too short to show it all at a useful size: come closer, start on the near half, and let them drag */
  if(W>H*1.15&&d>210){fitC.d=210;fitC.tz=9;}}
/* four levels of sharpness; it steps down by itself on a slow phone. ?q=0 to 3 fixes one */
var QL=Q.get('q')!==null?+Q.get('q'):3,QC=[250000,480000,900000,1700000];
/* zoom: pinch, wheel, or the + and - buttons. The Commander can also drag the view once closer in */
var YV=null,ZD={C:9999,D:0},ZS={C:0,D:0},CP={x:0,z:0},NEAR={C:34,D:24};
function zMax(r){return r==='C'?fitC.d:(H>W?128:104);}
function zHome(r){return r==='C'?9999:(H>W?100:78);}
function setZoom(d,px,py){var r=role,a=ZD[r]=ZD[r]||zHome(r),m=zMax(r),was=Math.min(a,m);d=OW.clamp(d,NEAR[r],m);if(r==='C'&&px!==undefined&&Math.abs(d-was)>.01){var g=toGround(px,py),f=1-d/was;CP.x+=(g.x-CP.x)*f*(d<was?1:.6);CP.z+=(g.z-(CP.z+fitC.tz/U3-Z0))*f*(d<was?1:.6);}ZD[r]=d>=m*.985?9999:d;clampCP();}
function clampCP(){var t=1-Math.min(1,Math.min(ZD.C,fitC.d)/(fitC.full||fitC.d));CP.x=OW.clamp(CP.x,-18*Math.min(1,t*1.5),18*Math.min(1,t*1.5));CP.z=OW.clamp(CP.z,-34*Math.min(1,t*1.4),30*Math.min(1,t*1.4));}
function zoomBy(f,px,py){setZoom(Math.min(ZD[role]||zHome(role),zMax(role))*f,px,py);}
function size(){W=innerWidth;H=innerHeight;var r=Math.min(devicePixelRatio||1,1.66,Math.sqrt(QC[QL]/(W*H))),w=Math.floor(W*r),h=Math.floor(H*r);R.setSize(w,h,false);CV.style.width='100%';CV.style.height='100%';paper.size(w,h);cam.aspect=W/H;cam.updateProjectionMatrix();fitC();}
addEventListener('resize',size);size();
function goal(){var d=G.drv,o,i;if(d.st!=='ok')return null;
  if(d.car)return G.pad&&!OW.padUsed(G,G.pad)?{x:OW.PADS[G.pad][0],z:OW.PADS[G.pad][1],t:'Take it to pad '+G.pad}:{t:'Where does it go? Ask your Commander.'};
  if(G.mark&&(o=OW.byId(G.O,G.mark.id))&&(o.st==='ground'||o.st==='set'))return {x:o.x,z:o.z,t:o.k==='w'?'Drag that scrap home':o.st==='set'?'Unbolt that gun':'Fetch that crate'};
  if(d.tow.length>=3)return {x:0,z:OW.K.SZ,t:'Full load. Drag it to SCRAP'};
  for(i=0;i<G.O.length;i++){o=G.O[i];if(o.k==='c'&&o.st==='ground')return {x:o.x,z:o.z,t:'Crate down! Go and grab it'};}
  if(d.tow.length)return {x:0,z:OW.K.SZ,t:'Drag it to SCRAP for cash'};
  return null;}
var LK={x:0,y:0,d:100},tgt=new T3.Vector3();
function draw(dt,now){var i,e,o,g,d=G.drv,T=G.T,live={},s,dv=role==='D',p,u;VT+=dt;
  /* camera first: effects need to know where it is */
  shake=Math.max(0,shake-dt*1.9);punch=Math.max(0,punch-dt*4);var sh=Math.min(1,shake);sh=sh*sh*(CALM?.2:1)*(dv?2.1:2.6);var qx=sh*(Math.sin(now*.047)+Math.sin(now*.083+2))*.5,qy=sh*(Math.sin(now*.059+1)+Math.sin(now*.097))*.5,fov=34-(CALM?0:punch*punch*2.4);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix();}
  var zr=role,zg=Math.min(ZD[zr]||zHome(zr),zMax(zr));ZS[zr]+=((zg||1)-(ZS[zr]||zg))*Math.min(1,9*dt);if(!ZS[zr])ZS[zr]=zg;var D=ZS[zr],cl=OW.clamp((D-NEAR[zr])/60,0,1),tilt;cl=cl*cl*(3-2*cl);
  if(dv){if(!draw.c)draw.c={x:d.x,z:d.z};draw.c.x+=(d.x+d.vx*.2*cl-draw.c.x)*Math.min(1,5*dt);draw.c.z+=(d.z+d.vz*.2*cl-draw.c.z)*Math.min(1,5*dt);tilt=.6+.38*cl;var lx=13.5*cl+17.6*(1-cl),cx=OW.clamp(draw.c.x,-lx,lx)*U3,cz=(OW.clamp(draw.c.z,-36,18.5)-1.6*cl+Z0)*U3;tgt.set(cx,(1-cl)*2.6,cz);paper.env.haze.value.set(D+6,.016);}
  else{/* choosing where a crate drops: show the yard if it is off the screen, then go back */
    var by=sel==='g'||sel==='m';document.body.classList.toggle('drop',by);if(by&&!YV){var yp=toScr(CP.x,0,16);if(yp.y>H-120||yp.y<230){YV={x:CP.x,z:CP.z};CP.z=16+Z0-fitC.tz/U3;clampCP();}else YV={};}else if(!by&&YV){if(YV.z!==undefined){CP.x=YV.x;CP.z=YV.z;clampCP();}YV=null;}
    CX+=(CP.x-CX)*Math.min(1,10*dt);CZ+=(CP.z-CZ)*Math.min(1,10*dt);tilt=.62+.46*cl;tgt.set(CX*U3,(1-cl)*2,fitC.tz+CZ*U3);paper.env.haze.value.set(D+20,.0012);}
  cam.position.set(tgt.x+qx*Math.min(1,D/60),tgt.y+Math.sin(tilt)*D+qy*Math.min(1,D/60),tgt.z+Math.cos(tilt)*D);LK.d=D;paper.env.fade.value.set(D+90,D+420);
  /* up close the lens goes shallow, like a model on a table */
  paper.env.dof.value.set(D,QL>1&&D<62&&!CALM?.011*(1-D/62):0);
  cam.lookAt(tgt.x+qx*.6,tgt.y,tgt.z);if(sh)cam.rotateZ(sh*.006*Math.sin(now*.041));cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();LK.x=-tgt.z;LK.y=-tgt.x;
  F3.begin();boom.begin(VT,cam,LK);cars.begin(VT);PR.count=PD.count=PB.count=PT.count=0;
  var far=dv?0:OW.clamp((D-120)/200,0,1),MK=1+far*.75,BG=1+far*.55;men.begin(VT);crew(dt,now);
  var see=function(x,z,r){return !dv||OW.hyp(x-d.x,z-d.z)<r;};
  /* raiders and flyers */
  for(i=0;i<G.E.length;i++){e=G.E[i];live[e.id]=1;g=VM[e.id]||(VM[e.id]={h:0,ph:e.id*.37,y:4,hp:e.hp,fl:-9,x:e.x,z:e.z,kb:0,st:0});s=OW.hyp(e.vx,e.vz);if(s>.1)g.h+=wrap(Math.atan2(e.vx,e.vz)-g.h)*Math.min(1,8*dt);g.ph+=s*dt*.62;if(e.hp<g.hp-.5){g.fl=VT;g.kb=Math.min(1,g.kb+(g.hp-e.hp)/22);}g.hp=e.hp;g.kb=Math.max(0,g.kb-dt*3.2);var gk=OW.hyp(e.x-g.x,e.z-g.z)>5?1:Math.min(1,11*dt);g.x+=(e.x-g.x)*gk;g.z+=(e.z-g.z)*gk;if(!see(e.x,e.z,19))continue;
    var fl=Math.max(0,1-(VT-g.fl)*6)*.8,mh=e.ty==='f'?OW.K.HPF:G.wave===1?OW.K.HP1:OW.K.HPW,top;
    if(e.ty==='w'){var hit=e.m==='wall'||(s<.05&&OW.hyp(e.x-d.x,e.z-d.z)<2);machine(e.id%2?'M04':'M09',1,at(g.x,g.z,s>.1?.05*Math.abs(Math.sin(g.ph*6.283)):0),g.h,.9*BG,{rx:.42*g.kb*g.kb,rz:.07*Math.sin(g.ph*6.283)*(s>.1?1:0),moving:s>.1,phase:g.ph,act:hit?((T*.8+e.id*.3)%1):-1,flash:fl,id:e.id});ring(g.x,g.z,.95*MK,0xff3a1e);if(far>.1)disc(g.x,g.z,.92*MK,0xff2a10);top=2.3;var fs=Math.floor(g.ph*2);if(fs!==g.st&&s>.1){g.st=fs;var fo=fs%2?.3:-.3;print(g.x+Math.cos(g.h)*fo,g.z-Math.sin(g.h)*fo,g.h,.17,.09);play('tread',{x:g.x,z:g.z,v:dv?.3:.09,gap:.06});}if(s>.1)boom.dust(at(g.x,g.z,.05),(VT*1.3+e.id*.37)%1,e.id,.55,1);}
    else{var ty=e.m==='latch'?2.1:e.m==='carry'?4.2:4;g.y+=(ty-g.y)*Math.min(1,6*dt);machine('D04',1,at(g.x,g.z,g.y+Math.sin(VT*3+e.id)*.12),g.h,.9*BG,{rx:-.16*Math.min(1,s/4)+.5*g.kb,rz:.08*Math.sin(VT*2+e.id),moving:true,phase:VT/.7+e.id*.31,flash:fl,id:e.id});ring(g.x,g.z,1*MK,0xff2fb4);disc(g.x,g.z,.8,0x241619);top=g.y+1.5;put(PB,at(g.x,g.z,g.y+1.02),1.5*BG,.5*BG,1.5*BG,0xff2fb4);
      if(e.m!=='go')for(var k=-1;k<2;k+=2)bar(at(g.x+k*.4,g.z,g.y),at(g.x+k*.25,g.z,Math.max(.6,g.y-1.4)),.18,0x241619);}
    if(e.hp<mh){p=at(g.x,g.z,top*(1+far*.4));put(PB,p,3.2*MK,.45*MK,.2,0x241619);put(PB,p.clone().add(new T3.Vector3(-1.5*MK*(1-e.hp/mh),.05,.15)),3*MK*Math.max(.03,e.hp/mh),.28*MK,.2,0xffe08a);}}
  /* crates, guns and wrecks */
  for(i=0;i<3;i++){var lead=i?towP[i-1]:d,q=towP[i],l=OW.hyp(lead.x-q.x,lead.z-q.z)||1,rope=i?1.7:2.1;if(l>rope){q.x+=(lead.x-q.x)*(1-rope/l);q.z+=(lead.z-q.z)*(1-rope/l);}}
  for(i=0;i<G.O.length;i++){o=G.O[i];live[o.id]=1;g=VM[o.id];if(!g){g=VM[o.id]={born:VT,r:o.id*2.4};if(o.k==='c'){g.m=solid(CG[o.ty==='g'?'g':'m']);g.ch=solid(chuteG);g.m.add(g.ch);SC.add(g.m);}}
    var x=o.x,z=o.z,y=0,shown=see(x,z,19);
    if(o.k==='w'){if(o.st==='tow'){var n=d.tow.indexOf(o.id);if(n>=0){x=towP[n].x;z=towP[n].z;var pr=n?towP[n-1]:d;g.r=Math.atan2(pr.x-x,pr.z-z);bar(at(pr.x,pr.z,.7),at(x,z,.5),.28,0x241619);if(OW.hyp(d.vx,d.vz)>1)boom.dust(at(x,z,.05),(VT*1.7+o.id*.3)%1,o.id,.8,1);if(OW.hyp(x-(g.tx||0),z-(g.tz||0))>.75){g.tx=x;g.tz=z;print(x,z,g.r,.42,.1);}}}else shown=see(x,z,19);
      if(shown||o.st==='tow'){var age=VT-g.born;p=at(x,z,-.12);machine(o.pad?'D04':o.id%2?'M04':'M09',1,p,g.r,.85,{age:age,id:o.id,rx:-.5,rz:o.id%2?1.1:-1.1,place:scatter(o.id)});if(age<5)boom.wreck(at(x,z,.5),.5,age,o.id);if(o.st==='ground'&&!dv)ring(x,z,.75*MK,0xffc83d);}
      continue;}
    var yaw=g.r;if(o.st==='air'){u=OW.clamp((T-o.t0)/((o.tl-o.t0)||1),0,1);if(o.sky)y=20*(1-u);else{x=o.fx+(o.x-o.fx)*u;z=o.fz+(o.z-o.fz)*u;y=Math.max(0,16*u*(1-u));g.r+=9*dt;}shown=see(x,z,23);}
    else if(o.st==='drv'){x=d.x;z=d.z;y=d.y+2.15-SQ*.8+.05*Math.abs(Math.sin(DPH*6.283));yaw=g.r=DH;shown=true;}
    else if(o.st==='fly'){e=null;for(var j=0;j<G.E.length;j++)if(G.E[j].tgt===o.id)e=G.E[j];if(e){x=e.x;z=e.z;}y=2.4;shown=see(x,z,23);}
    else if(o.st==='ground'){shown=see(x,z,23);ring(x,z,1.1+.12*Math.sin(now/130),0xffd24a);}
    g.m.visible=shown&&o.st!=='set';g.ch.visible=o.st==='air'&&!!o.sky;if(g.m.visible){g.m.position.copy(at(x,z,y));g.m.rotation.set(0,yaw,0);if(o.st==='drv'){g.m.rotateX(-LP*1.5);g.m.rotateZ(-LR*1.6);}}
    if(o.st==='set'&&shown){g.a=(g.a===undefined?Math.PI:g.a);g.a+=wrap((o.a||Math.PI)-g.a)*Math.min(1,10*dt);var kk=VT-(o.kick===undefined?-9:o.kick);var rc=kk<.3?(1-kk/.3)*(o.ty==='g'?.16:.24):0;machine(o.ty==='g'?'A01':'A02',0,at(o.x-Math.sin(g.a)*rc,o.z-Math.cos(g.a)*rc,.04),Math.PI,.8*BG,{yaw:wrap(g.a-Math.PI),act:kk<1.3?kk/1.3:-1,id:o.id});ring(o.x,o.z,1.5*(1+far*.25),0x2fd6bd);if(LK.d<170)gunners(o,g,kk);}}
  for(var id in VM)if(!live[id]){if(VM[id].m)SC.remove(VM[id].m);delete VM[id];}
  /* the driver's machine */
  var v=OW.hyp(d.vx,d.vz);DH+=wrap(d.h-DH)*Math.min(1,14*dt);DPH+=v*dt*.27;
  /* it leans into a start, back into a stop, into its turns, and strains against a load */
  var fw=d.vx*Math.sin(DH)+d.vz*Math.cos(DH),ac=dt>0?(fw-oldF)/dt:0,tr=dt>0?wrap(DH-oldH)/dt:0,ok=d.st==='ok';oldF=fw;oldH=DH;
  LP+=((ok?OW.clamp(ac*.011,-.24,.24)+(v>.8?.045*d.tow.length+(d.car?-.05:.03):0)+(d.ram>0?.3:0):0)-LP)*Math.min(1,9*dt);LR+=((ok?OW.clamp(tr*.045,-.2,.2)*Math.min(1,v/3):0)-LR)*Math.min(1,8*dt);SQ=Math.max(0,SQ-dt*2.2*(.3+SQ*2));
  if(oldS==='air'&&ok){SQ=.34;play('land',{x:d.x,z:d.z});burst('hit',d.x,d.z,.1,1.8);shake=Math.min(1.3,shake+(dv?.6:.15));if(dv)buzz(40);}oldS=d.st;
  p=at(d.x,d.z,d.y+(ok&&v>.5?.06*Math.abs(Math.sin(DPH*6.283)):0));var op={moving:v>.5&&ok,phase:DPH,act:-1,id:7,rx:-LP,rz:LR+(v>.5?.035*Math.sin(DPH*6.283):0),sq:SQ};
  var fs2=Math.floor(DPH*2);if(fs2!==stepN){stepN=fs2;if(ok&&v>.7){var fo2=fs2%2?.42:-.42;print(d.x+Math.cos(DH)*fo2,d.z-Math.sin(DH)*fo2,DH,.24,.13);play('step',{x:d.x,z:d.z,v:dv?(d.car||d.tow.length?.75:.55):.14,r:d.car?.86:1});if(dv)shake=Math.max(shake,d.car||d.tow.length?.2:.15);}}
  if(d.ram>0)op.act=.45;else if(d.car||d.st==='hang')op.act=.3;if(d.st==='air'){DT+=9*dt;op.rx=DT;p.y+=2;}else DT=0;if(d.st==='hang')op.rx=Math.sin(VT*8)*.35;if(d.st==='down'){op.rx=-1.4;p.y+=1;boom.wreck(at(d.x,d.z,.6),.5,2,7777);}
  var hs=1.02*BG;hero(p,DH,hs,op);if(far>.1)disc(d.x,d.z,1.15*MK,0x1e9bff);ring(d.x,d.z,(1.15+.05*Math.sin(now/200))*MK,0x35b8ff);if(d.y>.3)disc(d.x,d.z,.9,0x241619);if(v>2&&d.st==='ok')boom.dust(at(d.x-Math.sin(DH)*.6,d.z-Math.cos(DH)*.6,.05),(VT*1.6)%1,9999,d.ram>0?1.5:.85,1);
  /* the Commander's big gun, and the drone that flies an airstrike in */
  bgS+=wrap(bgA-bgS)*Math.min(1,9*dt);var bk=VT-bgK<.6?Math.pow(1-(VT-bgK)/.6,2)*.6:0;machine('A06',0,at(OW.K.BGX-Math.sin(bgS)*bk,OW.K.BGZ-Math.cos(bgS)*bk,.04),Math.PI,.72,{yaw:wrap(bgS-Math.PI),act:VT-bgK<1.3?(VT-bgK)/1.3:-1,id:3});
  if(G.run){ring(G.run.x,G.run.z,3.4,0xff3a1e,.12);disc(G.run.x,G.run.z,3.4,0xff3a1e);machine('D05',0,at(G.run.x,G.run.z+1.5,9),Math.PI,1.3,{moving:true,phase:VT/.5,id:5});}
  /* pads, scrap yard, marks, warning rings */
  for(i=1;i<OW.PADS.length;i++){var on=G.pad===i,us=OW.padUsed(G,i);padL[i].visible=!us;if(on||!us)ring(OW.PADS[i][0],OW.PADS[i][1],(on?1.9+.25*Math.sin(now/90):1.55)*(1+far*.2),on?0xffd24a:0xf6e6c8);if(on)disc(OW.PADS[i][0],OW.PADS[i][1],1.7,0xffd24a);}
  ring(OW.K.SX,OW.K.SZ,d.tow.length?3.1+.2*Math.sin(now/100):2.9,0xffc83d);
  o=G.mark?OW.byId(G.O,G.mark.id):null;if(o&&(o.st==='ground'||o.st==='set')){s=1.6+.3*Math.sin(now/90);ring(o.x,o.z,s,0xffffff,.14);disc(o.x,o.z,s,0xffffff);}
  if(!dv&&(sel==='g'||sel==='m'))for(i=0;i<7;i++)disc(-13.5+i*4.5,17,2.6+.15*Math.sin(now/160+i),0xffd24a);
  for(i=rings.length-1;i>=0;i--){p=rings[i];if(T>=p.tl||T<p.tl-6){rings.splice(i,1);continue;}ring(p.x,p.z,p.r,p.c,.12);disc(p.x,p.z,p.r*OW.clamp((T-p.t0)/((p.tl-p.t0)||1),.05,1),p.c,.1);}
  FAR=far;boom.thin=[.5,.3,.1,0][QL];flyShells();
  /* arrow round the driver's feet towards the job in hand */
  var gl=dv&&goal();if(gl&&gl.x!==undefined&&OW.hyp(gl.x-d.x,gl.z-d.z)>2.4){var an=Math.atan2(gl.x-d.x,gl.z-d.z),rr=2.5+.2*Math.sin(now/120);EU.set(0,an-Math.PI/2,0);put(PT,at(d.x+Math.sin(an)*rr,d.z+Math.cos(an)*rr,.16),2.6,1,2.6,0xffc83d,new T3.Quaternion().setFromEuler(EU));}
  /* the wall comes down a piece at a time, from the roads outwards */
  var up=Math.ceil(G.wall/100*WN),ord=[2,9,3,8,1,10,4,7,0,11,5,6];for(i=0;i<WN;i++){var w=ord[i],stand=i>=WN-up;if(wallUp[w]&&!stand&&G.wall<100){wallUp[w]=false;wallM[w].visible=false;ruinM[w].visible=true;var wx=WX0+w*WDX;burst('building',wx,OW.K.WALL+.5,.5,.6);play('collapse',{x:wx,z:OW.K.WALL});duck(.6);freeze(.06);shake=1;}else if(stand&&!wallUp[w]){wallUp[w]=true;wallM[w].visible=true;ruinM[w].visible=false;}}
  for(i=0;i<WN;i++)if(wallS[i]>0||wallM[i].rotation.x){wallS[i]=Math.max(0,wallS[i]-dt*4);wallM[i].rotation.x=wallS[i]*.09*Math.sin(now*.05);}
  cars.end();men.end();F3.end();boom.end();[PR,PD,PB,PT].forEach(function(m){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;});
  if(Q.get('skipdraw')&&(draw.n=(draw.n||0)+1)%8)return;
  paper.frame(tgt,false,OW.clamp(D*(dv?.52:.5),dv?16:18,122));}
/* weight: lean, recoil, footprints, camera */
var CALM=false;try{CALM=matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){}
var punch=0,LP=0,LR=0,SQ=0,oldF=0,oldH=Math.PI,oldS='ok',stepN=0,wallS=[0,0,0,0,0,0,0,0,0,0,0,0];
var CX=0,CZ=0,TRN=260,trN=0,TR=new T3.InstancedMesh(new T3.PlaneGeometry(1.7,1.7).rotateX(-Math.PI/2),new T3.MeshBasicMaterial({color:hex(0x6b3a28),transparent:true,opacity:.26,depthWrite:false,/* leave the picture's alpha alone: the ink pass draws its outlines from it */blending:T3.CustomBlending,blendSrc:T3.SrcAlphaFactor,blendDst:T3.OneMinusSrcAlphaFactor,blendSrcAlpha:T3.ZeroFactor,blendDstAlpha:T3.OneFactor}),TRN);TR.frustumCulled=false;TR.count=0;TR.renderOrder=4;SC.add(TR);
function print(x,z,a,l,w){EU.set(0,a,0);M4.compose(at(x,z,.02),QT.setFromEuler(EU),SV.set(w*U3,1,l*U3));QT.identity();TR.setMatrixAt(trN%TRN,M4);trN++;TR.count=Math.min(TRN,trN);TR.instanceMatrix.needsUpdate=true;}
var DH=Math.PI,DPH=0,DT=0,bgS=Math.PI,barrel={rotation:{y:0}};

/* ---------- things to find when you look closely ---------- */
var men=MARS.createMarines(SC,MT,paper),PO=MARS.POSE,MM=new T3.Matrix4(),TEALC=[.07,.62,.54];
function man(x,z,a,pose,id,h){MM.makeRotationY(a).setPosition(at(x,z,h||0));men.put(MM,pose,TEALC[0],TEALC[1],TEALC[2],0,LK.d,id);}
/* two to a gun: one loads, one points. They duck when it fires and wave their arms when a flyer has hold of it */
function gunners(o,g,kk){var i,held2=false;for(i=0;i<G.E.length;i++)if(G.E[i].tgt===o.id&&G.E[i].m==='latch')held2=true;for(i=0;i<2;i++){var s=i?1:-1,a=g.a,x=o.x+Math.cos(a)*s*1.12-Math.sin(a)*.35,z=o.z-Math.sin(a)*s*1.12-Math.cos(a)*.35;man(x,z,held2?a+Math.PI*.5*s:a,held2?PO.THROW:kk<.35?PO.CROUCH:i?PO.AIM:PO.IDLE,o.id*10+i);}}
/* the people who live here. Off duty they wander the yard; when raiders come close some man the wall; near explosions they duck */
var CREWP=[[-9,19.6],[-5.4,15],[4.4,14.6],[10.6,20.4],[.6,20.8],[-13.4,17.6],[13.4,17],[-3.4,18.8],[3.2,19.6],[-7.4,16.6]],CRW=[];
for(var ci=0;ci<11;ci++){var cp=CREWP[ci%CREWP.length];CRW.push({x:cp[0]+ci%3*.6,z:cp[1],h:ci,ph:ci*.3,t:ci*.7%3,tx:cp[0],tz:cp[1],duck:0,post:ci<6?[(ci<3?-9.5:9.5)+(ci%3-1)*1.5,13.1]:null});}
function crew(dt,now){if(LK.d>190)return;var d=G.drv,i,c,near=false;for(i=0;i<G.E.length;i++)if(G.E[i].ty==='w'&&G.E[i].z>-14)near=true;
  for(i=0;i<CRW.length;i++){c=CRW[i];var gx=c.tx,gz=c.tz,l,on=near&&c.post;if(on){gx=c.post[0];gz=c.post[1];}
    if(shake>.55&&c.duck<=0&&OW.hyp(c.x-d.x,c.z-d.z)<30)c.duck=.5+i%4*.15;c.duck-=dt;
    var ax=c.x-d.x,az=c.z-d.z;l=OW.hyp(ax,az);if(l<1.9&&d.st!=='hang'){c.x+=ax/(l||1)*(1.95-l);c.z+=az/(l||1)*(1.95-l);c.h=Math.atan2(ax,az);}
    var dx=gx-c.x,dz=gz-c.z;l=OW.hyp(dx,dz);
    if(l>.25&&c.duck<=0){var sp=(on?3:1.7)*dt;c.x+=dx/l*sp;c.z+=dz/l*sp;c.h+=wrap(Math.atan2(dx,dz)-c.h)*Math.min(1,9*dt);c.ph+=sp*.42;c.x=OW.clamp(c.x,-17,17);c.z=OW.clamp(c.z,12.9,21.6);man(c.x,c.z,c.h,PO.RUN+((c.ph*PO.NRUN)%PO.NRUN),500+i);}
    else{if(on)c.h+=wrap(Math.PI+(i%3-1)*.25-c.h)*Math.min(1,6*dt);else if((c.t-=dt)<0&&c.duck<=0){c.t=1.5+(i*37%10)*.35;var p=CREWP[Math.floor(Math.random()*CREWP.length)];c.tx=p[0]+Math.random()*1.6-.8;c.tz=p[1]+Math.random()*1.2-.6;}
      man(c.x,c.z,c.h,c.duck>0?PO.CROUCH:on?PO.AIM:PO.IDLE,500+i);}}}
/* the claw machine: Khal's Mantis with fittings bolted on, each fixed to the part it moves with. Metres; it faces -z */
var HK=[],HR=[],HM=new T3.Matrix4(),HL=new T3.Matrix4();
function prim(k,p,s,c,r){var g=(k==='c'?new T3.CylinderGeometry(.5,.5,1,10):k==='s'?new T3.SphereGeometry(.5,12,9):k==='k'?new T3.ConeGeometry(.5,1,8):k==='t'?new T3.TorusGeometry(.5,.13,6,14):new T3.BoxGeometry(1,1,1)),q=new T3.Color(c),a=[],i;if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');for(i=0;i<g.attributes.position.count;i++)a.push(q.r,q.g,q.b);g.setAttribute('color',new T3.Float32BufferAttribute(a,3));g.scale(s[0],s[1],s[2]);if(r){g.rotateX(r[0]);g.rotateY(r[1]||0);g.rotateZ(r[2]||0);}g.translate(p[0],p[1],p[2]);if(k==='s')return g;g.computeVertexNormals();return g;}
(function(){var ui=UID.M07,ST=0x6b6570,DK=0x2f2833,CR=0xf2e6d0,TL=0x14a08c,YL=0xe8b23a,LT=0xffc04a,GD=0xd99a2a,RD=0xc8402c,P={},add=function(k){var a=[].slice.call(arguments,1);(P[k]=P[k]||[]).push(prim.apply(null,a));};
  [[10,-.72],[11,.72]].forEach(function(L){var k=L[0],x=L[1];
    add(k,'b',[x,1.22,-.62],[.5,.42,.16],TL);add(k,'b',[x,1.22,-.71],[.34,.1,.05],CR);[-.17,.17].forEach(function(u){add(k,'c',[x+u,1.36,-.71],[.06,.05,.06],DK,[Math.PI/2]);});
    [-.2,.2].forEach(function(u){add(k,'c',[x+u,.78,-.5],[.09,.78,.09],ST);add(k,'c',[x+u,.52,-.5],[.15,.34,.15],DK);});
    [-.24,0,.24].forEach(function(u,i){add(k,'b',[x+u,.13,-.86],[.19,.2,.36],i===1?YL:DK,[.18]);});add(k,'b',[x,.12,.76],[.34,.18,.26],DK);
    add(k,'t',[x+(x<0?-.48:.48),1.5,.1],[.34,.34,.5],DK,[0,Math.PI/2]);});
  [[2,-1],[6,1]].forEach(function(L){var k=L[0],s=L[1];add(k,'c',[s*1.28,3.05,-.72],[.13,.9,.13],ST,[.5]);add(k,'c',[s*1.28,3.28,-.6],[.21,.42,.21],DK,[.5]);add(k,'b',[s*1.2,4.17,0],[.62,.08,.9],CR);add(k,'b',[s*1.2,4.22,-.2],[.5,.03,.14],RD);add(k,'t',[s*1.72,3.4,.32],[.5,.5,.6],DK,[0,Math.PI/2]);
    [-.36,0,.36].forEach(function(z){add(k,'s',[s*1.46,4.23,z],[.08,.06,.08],DK);add(k,'s',[s*.95,4.23,z],[.08,.06,.08],DK);});});
  [4,5,8,9].forEach(function(k,i){var x=[-1.6,-.74,.74,1.6][i],s=(i===0||i===2)?1:-1;[0,1,2,3].forEach(function(n){add(k,'k',[x+s*.2,2.62,-.85-n*.3],[.13,.24,.13],CR,[0,0,-s*Math.PI/2]);});[0,1,2].forEach(function(n){add(k,'b',[x,2.86,-.8-n*.36],[.34,.03,.13],n%2?DK:YL);});add(k,'c',[x,2.87,-.62],[.2,.08,.2],ST);});
  /* the cab: a caged seat on the shoulders with the driver in it, and what they have picked up on the way */
  add(1,'b',[0,4.2,-.1],[1.02,.12,1.1],DK);add(1,'b',[0,4.55,.3],[.6,.62,.14],0x7a4a30);add(1,'b',[0,4.48,.02],[.36,.44,.3],0xf4f1ea);add(1,'b',[-.24,4.46,-.14],[.1,.1,.36],0xf4f1ea,[.3]);add(1,'b',[.24,4.46,-.14],[.1,.1,.36],0xf4f1ea,[.3]);
  add(1,'s',[0,4.88,.0],[.42,.42,.42],0xf4f1ea);add(1,'s',[0,4.88,-.1],[.33,.27,.32],GD);add(1,'b',[0,5.11,.02],[.08,.05,.3],TL);
  [-.3,.3].forEach(function(x){add(1,'c',[x,4.42,-.42],[.05,.36,.05],ST,[-.4]);add(1,'s',[x,4.6,-.5],[.11,.11,.11],RD);});
  [-.5,.5].forEach(function(x){add(1,'c',[x,4.78,-.56],[.07,1.1,.07],YL,[.12]);add(1,'c',[x,4.78,.42],[.07,1.1,.07],YL);add(1,'c',[x,5.32,-.05],[.07,.98,.07],YL,[Math.PI/2]);});add(1,'c',[0,5.32,-.54],[.07,1.04,.07],YL,[0,0,Math.PI/2]);add(1,'c',[0,5.32,.42],[.07,1.04,.07],YL,[0,0,Math.PI/2]);
  [-.36,-.12,.12,.36].forEach(function(x){add(1,'c',[x,5.42,-.56],[.18,.14,.18],DK,[Math.PI/2]);add(1,'c',[x,5.42,-.64],[.14,.04,.14],LT,[Math.PI/2]);});
  [-.42,.42].forEach(function(x){add(1,'c',[x,4.5,.92],[.17,1,.17],ST);add(1,'c',[x,5.02,.94],[.22,.1,.22],DK);add(1,'c',[x,4.3,.92],[.21,.12,.21],DK);});
  for(var i=0;i<5;i++)add(1,'b',[0,2.95+i*.24,.96],[.4,.045,.07],YL);[-.22,.22].forEach(function(x){add(1,'b',[x,3.45,.94],[.045,1.24,.05],YL);});
  add(1,'c',[.62,5.35,.36],[.03,1.5,.03],DK);add(1,'b',[.62,5.98,.56],[.02,.26,.42],RD);add(1,'c',[0,4.36,.72],[.18,.16,.18],0xb0522f);add(1,'c',[0,4.56,.72],[.13,.32,.13],0x3f8a45);add(1,'c',[.1,4.58,.72],[.07,.16,.07],0x3f8a45,[0,0,-.7]);add(1,'s',[0,4.74,.72],[.07,.06,.07],0xf07aa8);
  for(var k in P){fleet.part(ui,+k,0,0,0,HL);var g=MARS.mergeGeometries(P[k]);g.applyMatrix4(HL.clone().invert());g.computeVertexNormals();var m=solid(g);m.matrixAutoUpdate=false;m.visible=false;SC.add(m);HK.push(m);HR.push(+k);}})();
function hero(p,a,s,o){machine('M07',0,p,a,s,o);var show=LK.d<175,i,U=fleet.units[UID.M07],act=o.act===undefined?-1:o.act;
  for(i=0;i<HK.length;i++){HK[i].visible=show;if(!show)continue;var k=HR[i],q=act>=0&&(U.under[k]||!o.moving);fleet.part(UID.M07,k,q?2:o.moving?1:0,q?act:o.phase||0,o.yaw||0,HL);HK[i].matrix.multiplyMatrices(MX,HL);HK[i].matrixWorld.copy(HK[i].matrix);}
  if(show&&G.drv.st==='ok'){HM.makeTranslation(.42,5.1,.94).premultiply(MX);var e=HM.elements;boom.dust(new T3.Vector3(e[12],e[13],e[14]),VT,8801,.22*s,.7);}}
