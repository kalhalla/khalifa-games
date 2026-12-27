/* ---------- levels and saved progress ---------- */
var LEVELS=[
  /* the Dustway: brown rock */
  {sec:0,tier:0,jobs:1,n:'Loose Tooth',r:1.0,m:6,sd:17,limit:0,inc:8,shower:[24,30,3],distract:0,seams:2,gold:2.5,work:3,par:26,hint:'One of you drills, the other shoots. The gold seam round the back pays extra, if you crack it before the diamond comes loose.',foes:[{k:0,t:16,every:13,max:1}]},
  {sec:0,tier:2,jobs:1,n:'Mind Your Head',r:1.4,m:9,sd:21,limit:90,inc:6,rk:0.3,shower:[14,22,5],distract:0,seams:2,work:3.4,par:30,hp:3,hard:2.3,glass:1,hint:'This one is glass: three hard knocks and it shatters. The geyser is quick, but can you stop in time?',haz:[{k:'vent',x:5.6,z:-9.5,d:-0.42,len:15,T:8,on:3,warn:2.2,off:1}]},
  {sec:0,tier:2,jobs:1,n:'Butterfingers',r:1.1,m:6,sd:23,limit:65,inc:9,shower:[17,24,4],distract:0,seams:2,work:3.4,acc:0.09,par:36,alt:{a:1.95,r:2.0,m:13,seams:4,pay:120},hint:'Two diamonds, time for one. The small one is easy. The big one pays 120 more, and the magnet wants it too.',haz:[{k:'mag',x:8.6,z:-11.5,R:8.5,T:9,on:3.2,warn:2}],foes:[{k:0,t:8,every:9,max:2}]},
  {sec:0,tier:3,jobs:1,n:'Wide Load',r:1.9,m:8,sd:31,limit:135,inc:9,shower:[20,26,4],distract:0,seams:3,work:3.2,acc:0.12,par:60,hp:3,hard:3.4,round:1,hint:'Short cut: straight through the boom, and three hits will smash it. Long way: round the side, through the mines.',haz:[{k:'arm',x:0,z:-18,len:5.2,w:0.5,a0:1.2,n:2,say:'Time it, or go round'}],mines:[[8.5,-11.5],[9.5,-18],[8,-24.5],[-8.5,-11.5],[-9.5,-18],[-8,-24.5]]},
  {sec:0,tier:4,jobs:1,n:'Old Stubborn',r:2.3,m:10,sd:27,limit:150,inc:7,shower:[13,20,6],distract:0,seams:4,work:3.3,acc:0.13,seq:1,blast:1,par:58,hint:'Bright seam first, in order. Drill it safely, or have the Gunner shoot it open and get blown off the rock. Claim jumpers are waiting.',foes:[{k:1,t:2.5,every:9,max:2,free:1},{k:0,t:12,every:16,max:1}]},
  /* the Whistling Ring: ice */
  {sec:1,tier:2,n:'Tailwind',r:1.6,m:15,sd:25,limit:100,inc:16,distract:0.1,seams:3,work:3.8,par:24,hint:'That ice boulder blows a geyser across your path. Catch it right and it does the hauling.',haz:[{k:'vent',x:5.6,z:-9.5,d:-0.42,len:15,T:9,on:3,warn:2.2,off:1}]},
  {sec:1,tier:3,n:'Crosswinds',r:1.8,m:17,sd:26,limit:90,inc:15,distract:0.1,seams:3,work:3.8,par:36,hint:'Two geysers now, taking turns. Each one shoves you the opposite way.',haz:[{k:'vent',x:6.4,z:-11.5,d:-0.95,len:14,T:10,on:2.8},{k:'vent',x:-6.4,z:-15.5,d:0.95,len:14,T:10,on:2.8,off:5}]},
  {sec:1,tier:2,n:'The Turnstile',r:1.7,m:17,sd:27,limit:90,inc:15,distract:0.1,seams:3,work:4,par:35,hint:'A wrecked boom sweeps the way home, and it cuts ropes. Go through just behind it.',haz:[{k:'arm',x:6.5,z:-15,len:8,w:0.62,a0:1.2}]},
  {sec:1,tier:1,n:'Bar of Soap',r:1.1,m:7,sd:30,limit:75,inc:8,distract:0.12,seams:4,work:3,par:32,hint:'A tiny diamond, light and slippery, with a geyser blowing over the seams. Drill between blasts.',haz:[{k:'vent',a:1.25,d:-0.45,len:15,T:8,on:2.2,warn:2.2,off:1}]},
  {sec:1,tier:4,n:'Whiteout',r:2.0,m:19,sd:28,limit:85,inc:13,distract:0.12,seams:4,work:3.8,par:42,hint:'The geyser blows straight at the boom. Pick your moment.',haz:[{k:'arm',x:-6.6,z:-16.5,len:8,w:-0.6,a0:1.6},{k:'vent',x:5.8,z:-9.8,d:-0.5,len:14,T:10,on:2.8}]},
  /* the Cinder Yard: lava and scrap */
  {sec:2,tier:2,n:'Scrap Magnet',r:1.7,m:20,sd:26,limit:75,inc:14,distract:0.1,seams:3,work:4.4,par:28,hint:'Pink rings mean the magnet is pulling. Swing wide, or haul between pulses.',haz:[{k:'mag',x:6.8,z:-15.5,R:9,T:9,on:3.4,warn:2}]},
  {sec:2,tier:3,n:'Sunburn',r:1.9,m:19,sd:26,limit:88,inc:14,distract:0.1,seams:3,work:3.8,par:38,hint:'When the star flares, get into the blue shade. The rock, the ship and even the diamond will shelter you.',haz:[{k:'flare',a:[1.57,-1.57],T:17,on:2.2,warn:4}]},
  {sec:2,tier:2,n:'Slingshot',r:1.8,m:22,sd:28,limit:76,inc:11,distract:0.12,seams:4,work:4.4,par:41,hint:'These magnets swap: pink pulls, blue pushes. Let one pull you in and the other throw you home.',haz:[{k:'mag',x:6.4,z:-12.5,R:8,T:7,on:2.6,flip:1,say:'Pink pulls, blue pushes'},{k:'mag',x:-6.6,z:-18,R:8,T:7,on:2.6,flip:1,off:3.5}]},
  {sec:2,tier:4,n:'Frying Pan',r:2.1,m:24,sd:28,limit:78,inc:10,distract:0.12,seams:4,work:4.4,par:47,hint:'Lava jets from the rock and flares from the sky. Know where your shade is before you need it.',haz:[{k:'flare',a:[1.57,-1.57,2.4],T:15,on:2.4,warn:4},{k:'vent',x:6.2,z:-11,d:-0.8,len:13,T:9,on:2.6}]},
  {sec:2,tier:4,n:'The Big Payday',r:2.4,m:24,sd:30,limit:110,inc:12,distract:0.12,seams:4,work:4,par:58,hint:'The biggest stone in the Yard, with everything in the way. Bring it home.',haz:[{k:'arm',x:7.2,z:-17,len:8.4,w:0.55,a0:1.2},{k:'mag',x:-7.4,z:-14,R:8.5,T:10,on:3},{k:'flare',a:[-1.57,1.57],T:19,on:2.2,warn:4}]}
];
var SECTORS=[{n:'The Dustway',d:'Brown rock and easy money. Every crew starts here.'},{n:'The Whistling Ring',d:'Ice that blows, and wrecks that never stopped turning.'},{n:'The Cinder Yard',d:'Hot rock, angry scrap and a star with a temper.'}];

/* ---------- hazards ----------
   A level lists them: haz:[{k:'vent',...}]. Every hazard's state must be a pure function of t (the level clock) and its own settings,
   because in co-op the clock is the only thing friends receive. setup and sync run for everyone; step runs only where the physics runs. */
var HAZ={},hazOn=[];
function hazSetup(){
  hzIdle=0;  hazClear();
  (LV.haz||[]).forEach(function(c){var K=HAZ[c.k];if(!K)return;var h={c:c,g:new THREE.Group()};W.add(h.g);K.setup(h,c);hazOn.push(h);});
}
function hazClear(){hazOn.forEach(function(h){W.remove(h.g);h.g.traverse(function(o){if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==wlStone&&!(hzMats&&o.material===hzMats.solid))o.material.dispose();});});hazOn=[];}
/* bots pull their full share only while a person is flying. If everyone on the crew sits still, the bots slack off too, so nobody wins by waiting. */
var hzIdle=0;
function hazStep(dt){hzIdle+=dt;for(var j=0;j<players.length;j++)if((players[j]===ME()||players[j].remote)&&players[j].thrusting)hzIdle=0;LV.crew=hzIdle>5?0.05:CREW;
  for(var i=0;i<hazOn.length;i++){var h=hazOn[i];if(HAZ[h.c.k].step)HAZ[h.c.k].step(h,h.c,dt);}}
function hazSync(dt){for(var i=0;i<hazOn.length;i++){var h=hazOn[i];if(HAZ[h.c.k].sync)HAZ[h.c.k].sync(h,h.c,dt);}}
/* bots ask this before they thrust; return a changed {x,z} to make them respect a hazard */
function hazAvoid(p,v){
  if(p.respawn>0)return v;
  for(var i=0;i<hazOn.length;i++){var K=HAZ[hazOn[i].c.k];if(K.avoid)v=K.avoid(hazOn[i],hazOn[i].c,p,v)||v;}
  return v;
}

/* ---------- the four hazards ----------
   vent  a geyser that blows on a rhythm. The jet shoves you and the diamond along it, so it is a wall or a free ride.
   arm   a wrecked boom that turns for ever. It bats people and diamonds, and cuts any rope it passes through.
   mag   a scrap magnet that pulses: pink rings pull in, and with flip:1 every other pulse is blue and pushes away.
   flare the star flares from one side. Anything in the open is blown and has its rope burnt; the rock, the ship and the diamond give shade.
   Every rhythm is: quiet, warning, on. The first one always comes late enough to be seen. */
var hzO=new THREE.Object3D(),hzCol=new THREE.Color(),hzMats=null;
/* seconds into the cycle n, and u: how far through the warning (0 to 1) or the burst */
function hzPh(c){
  var T=c.T,w=c.warn||2,tt=t+(c.off||0),n=Math.floor(tt/T),f=tt-n*T,a=T-c.on;
  if(tt<0)return {n:n,s:0,u:0,left:a-f};
  return f>=a?{n:n,s:2,u:(f-a)/c.on,left:0}:(f>=a-w?{n:n,s:1,u:1-(a-f)/w,left:a-f}:{n:n,s:0,u:0,left:a-f});
}
function hzSuit(p){return 1-0.13*upv(p,'suit');}
/* push something along (x,z), but never past top speed that way: a setback, not a cannon */
/* how hard a hazard may shove the diamond: gently if nobody is flying, and never outwards once it is far out, so it cannot be thrown away for good */
function hzGem(x,z){if(D.pos.x*x+D.pos.z*z>0&&Math.hypot(D.pos.x,D.pos.z)>LV.sd+3)return 0;return hzIdle>5?0.25:1;}
function hzPush(b,x,z,acc,top,dt){if(b===D){var q=hzGem(x,z);acc*=q;top*=q;}if(acc<=0)return;var v=b.vel.x*x+b.vel.z*z;if(v>=top)return;var a=Math.min(acc*dt,top-v);b.vel.x+=x*a;b.vel.z+=z*a;}
function hzLive(){return !D.falling&&!D.cap&&!D.lock;}
function hzSnd(f){try{if(SND.ctx&&!SND.muted&&!SND.cgMute&&state==='play')f();}catch(_){}}
/* once a level, the first time a hazard warns; and a sound each time it goes off */
function hzCue(h,ph,text,snd){
  if(state!=='play')return;
  if(ph.s===1&&!h.told&&text&&toastT<=0.5){h.told=true;toast(text,2.6);}
  if(ph.s!==h.was){h.was=ph.s;if(snd)snd(ph.s);}
}
function hzMat(){
  if(hzMats)return hzMats;
  hzMats={solid:kitMat({envMapIntensity:0.8},0.35)};
  return hzMats;
}
/* steam or burning gas: soft clouds that face the camera, thick at the mouth and torn at the edges */
function hzSteam(col,hot){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{T:{value:wlTex},c:{value:new THREE.Color(col)},t:fxT,a:{value:1},hot:{value:hot?1:0}},
  vertexShader:'varying vec2 q;varying float s,z;void main(){q=position.xy;vec4 o=instanceMatrix[3];float r=length(instanceMatrix[0].xyz);s=fract(o.x*3.7+o.y*5.1);z=o.z;vec4 m=modelViewMatrix*vec4(o.xyz,1.);m.xy+=position.xy*r;gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying vec2 q;varying float s,z;uniform sampler2D T;uniform vec3 c;uniform float t,a,hot;void main(){float d=length(q);float n=texture2D(T,q*.20+vec2(z*.05-t*.35,z*.03)).r;float f=smoothstep(1.,.05,d+(.5-n)*1.1);f*=f;float near=exp(-max(z,0.)*.16);vec3 k=mix(c*(.45+.5*n),mix(vec3(1.),vec3(1.,.85,.5),hot),near*.55*n*1.4)*(.75+.25*q.y);gl_FragColor=vec4(k*f*a*.55,f*a*mix(.30,.12,hot));}'});}
/* where a geyser will blow: chevrons running along a lane with no hard edge anywhere */
function hzLaneMat(col){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.AdditiveBlending,uniforms:{o:{value:0},s:{value:0},L:{value:15},c:{value:new THREE.Color(col)}},
  vertexShader:'varying vec2 p;uniform float L;void main(){float z=position.z*L+.8*(1.-position.z),w=1.1+.09*z;p=vec2(position.x*1.25,z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x*1.25*w,0.,z,1.);}',
  fragmentShader:'varying vec2 p;uniform float o,s,L;uniform vec3 c;void main(){float x=abs(p.x),v=p.y/L,e=smoothstep(.0,.10,v)*(1.-smoothstep(.62,1.,v));float y=p.y*.40+x*.55-s,f=abs(fract(y)-.5)*2.;float w=fwidth(y)*2.;float ch=smoothstep(.62-w,.62+w,f)*(1.-smoothstep(.62,.80,x));float ed=exp(-pow((x-.98)*14.,2.));float fl=(1.-smoothstep(.2,1.,x))*.10;gl_FragColor=vec4(mix(c,vec3(1.),.45)*(ch*.62+ed*.45+fl)*e*o,1.);}'});}
/* the pull or push of a magnet: ripples that run inwards or outwards, fading at both ends, never wider on screen than a finger */
function hzFieldMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{o:{value:0},s:{value:0},c:{value:new THREE.Color(1,1,1)},R:{value:8},T:{value:wlTex}},
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform float o,s,R;uniform vec3 c;uniform sampler2D T;void main(){float r=length(p)/R;if(r>1.)discard;float n=texture2D(T,p*.07).r;float y=r*3.2+s+(n-.5)*.22,f=fract(y),w=fwidth(y);float a=pow(f,7.)*(1.-smoothstep(1.-max(.05,w),1.,f))*1.3+.10*f;a*=smoothstep(.16,.34,r)*(1.-smoothstep(.82,.98,r))*.75;float ed=exp(-pow((r-.965)/max(.010,fwidth(r)*1.2),2.));gl_FragColor=vec4(c*(a+ed*.8+.07*(1.-r*r))*o,.10*o);}'});}
/* the band of shade behind something solid when the flare burns: cool, hatched, brightest along the line you must reach, gone at the far end */
function hzShadeMat(edge){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{o:{value:0},t:fxT},
  vertexShader:'varying vec2 p;varying vec2 m;void main(){p=position.xz;m=vec2(position.x*length(instanceMatrix[0].xyz),position.z*length(instanceMatrix[2].xyz));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:edge?'varying vec2 p,m;uniform float o,t;void main(){float x=1.-abs(p.x)*2.,e=smoothstep(0.,.22,p.y)*pow(1.-p.y,1.2);float d=.55+.45*smoothstep(.35,.5,abs(fract(m.y*.5-t*.7)-.5));gl_FragColor=vec4(vec3(.42,.85,1.)*x*d*e*o*1.3,0.);}'
    :'varying vec2 p,m;uniform float o,t;void main(){float x=abs(p.x)*2.,e=smoothstep(0.,.25,p.y)*pow(1.-p.y,1.3);float h=smoothstep(.40,.5,abs(fract((m.x+m.y)*.42)-.5));float g=.22+.5*pow(x,5.)+.10*h;gl_FragColor=vec4(vec3(.10,.38,.95)*g*e*o,(.62*e)*o);}'});}
function hzFlat(col,op,add){return new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,fog:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});}
/* many small solids into one painted mesh, so a whole machine costs one draw. parts: [geometry, colour, x,y,z, rx,ry,rz] */
function hzMerge(parts){
  /* rock is drawn as rock, with the same stone as the asteroid */
  var stone=parts.filter(function(q){return q[0].userData.rock;});parts=parts.filter(function(q){return !q[0].userData.rock;});
  var m=new THREE.Mesh(kitMerge(parts.map(function(q){var c=hzCol.setHex(q[1]),hi=Math.max(c.r,c.g,c.b),lo=Math.min(c.r,c.g,c.b),rock=q[0].userData&&q[0].userData.rock,box=q[0].userData&&q[0].userData.box;
    hzO.position.set(q[2]||0,q[3]||0,q[4]||0);hzO.rotation.set(q[5]||0,q[6]||0,q[7]||0);hzO.scale.set(1,1,1);hzO.updateMatrix();
    return {g:q[0],c:q[1],k:q[8]||(rock?[0.9,0,0]:(hi-lo<0.12&&hi>0.3?KM.steel:KM.paint)),m:hzO.matrix.clone()};})),hzMat().solid);m.castShadow=m.receiveShadow=true;
  if(stone.length){var s=new THREE.Mesh(wlMerge(stone.map(function(q){return {g:q[0],m:wlMat(q[2]||0,q[3]||0,q[4]||0,q[5]||0,q[6]||0,q[7]||0)};})),wlStone);s.castShadow=s.receiveShadow=true;m.add(s);}
  return m;
}
/* flat shapes on the play layer: a list of corners [x,z], two triangles for every four */
function hzQuads(q){
  var P=[],i,k,o=[0,1,2,1,3,2];for(i=0;i<q.length;i+=4)for(k=0;k<6;k++)P.push(q[i+o[k]][0],0,q[i+o[k]][1]);
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));return g;
}
function hzBox(x,y,z){var r=Math.min(x,y,z)*0.22;return Math.min(x,y,z)>0.3?kitBox(x,y,z,Math.min(0.09,r)):new THREE.BoxGeometry(x,y,z);}
function hzLump(r,seed){var g=wlChunk(Math.abs(Math.round(seed*3))+7,2).scale(r*1.1,r*1.1,r*1.1);g.userData.rock=true;return g;}

/* --- geyser: {k:'vent', x,z a floating boulder, or a: angle on the asteroid; d: which way it blows (0 = straight at the ship); len, T, on, off} --- */
function hzVent(h,c){
  h.hit=[];h.dx=Math.sin(c.d);h.dz=-Math.cos(c.d);h.len=c.len||15;
  if(c.a!==undefined){h.x=RR*0.96*Math.sin(c.a);h.z=-RR*0.96*Math.cos(c.a);}else{h.x=c.x;h.z=c.z;h.solid=1.35;}
}
/* where a point sits in the jet: s along it, l across it, w half its width there */
function hzJet(h,x,z){var rx=x-h.x,rz=z-h.z,s=rx*h.dx+rz*h.dz;return {s:s,l:-rx*h.dz+rz*h.dx,w:1.1+0.09*Math.max(0,s)};}
HAZ.vent={
  setup:function(h,c){
    hzVent(h,c);var hot=(LV.sec||0)===2,rk=hot?0x4a3630:0x9fc4d8,rim=hot?0xff7a22:0xe6fbff,L=h.len,i,q=[],parts=[];
    h.g.position.set(h.x,0,h.z);h.g.rotation.y=Math.atan2(h.dx,h.dz);
    h.col=hot?0xff6a18:0x7fe4ff;
    if(h.solid)parts.push([hzLump(1.45,c.x),rk,0,0.6,-0.5],[hzLump(0.8,2),rk,1.1,-0.1,-0.9],[hzLump(0.7,4),rk,-1.0,0.9,-1.0]);
    for(i=0;i<7;i++){var a=i/7*6.283;parts.push([hzLump(0.34+0.1*(i%3),i+3),i%2?rim:rk,Math.cos(a)*0.85,0.95+Math.sin(a)*0.85,0.75+0.12*(i%2),i,i*2,0]);}
    parts.push([new THREE.CylinderGeometry(0.42,0.7,0.9,7,1,true),0x1a1a22,0,0.95,0.6,Math.PI/2,0,0]);
    h.g.add(hzMerge(parts));
    /* the lane it will fill, and arrows running along it */
    h.lane=new THREE.Mesh(hzQuads([[-1,0],[1,0],[-1,1],[1,1]]),hzLaneMat(h.col));h.lane.material.uniforms.L.value=L;h.lane.position.y=0.08;h.lane.frustumCulled=false;h.g.add(h.lane);
    h.puff=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),hzSteam(h.col,hot),54);h.puff.frustumCulled=false;h.g.add(h.puff);
    h.gl=mkGlow(h.col,3,0.2);h.gl.position.set(0,0.95,1.1);h.g.add(h.gl);
  },
  step:function(h,c,dt){
    var i,p,j,ph=hzPh(c);
    if(h.solid){for(i=0;i<players.length;i++)if(players[i].respawn<=0)collideStatic(players[i],h.x,h.z,h.solid,0.3);if(hzLive())collideStatic(D,h.x,h.z,h.solid,0.2);}
    if(ph.s!==2)return;
    var k=c.f||1;
    for(i=0;i<players.length;i++){p=players[i];if(p.respawn>0)continue;j=hzJet(h,p.pos.x,p.pos.z);
      if(j.s>0.3&&j.s<h.len&&Math.abs(j.l)<j.w+0.2){hzPush(p,h.dx,h.dz,(27-15*j.s/h.len)*k*hzSuit(p),11,dt);if(h.hit[i]!==ph.n){h.hit[i]=ph.n;doFx(3,p.pos.x,1,p.pos.z);}}}
    if(hzLive()){j=hzJet(h,D.pos.x,D.pos.z);if(j.s>0&&j.s<h.len&&Math.abs(j.l)<j.w+D.r*0.6)hzPush(D,h.dx,h.dz,(2.2-1.1*j.s/h.len)*k,3.6,dt);}
  },
  sync:function(h,c,dt){
    var ph=hzPh(c),i,u,L=h.len,on=ph.s===2,pu=0.5+0.5*Math.sin(t*(7+9*ph.u));
    h.lane.material.uniforms.o.value=on?0.45:(ph.s===1?0.35+0.65*ph.u*(CALM?0.7:0.6+0.4*pu):0.20);h.sc=(h.sc||0)+dt*(on?1.5:0.35);h.lane.material.uniforms.s.value=h.sc%1;
    /* the plume runs out from the mouth when it starts and is cut off at the mouth when it stops */
    for(i=0;i<54;i++){
      var sp=(i*0.618)%1,q=((sp+t*(on?1.5:0.35))%1),x=0,s1=0;
      if(on){x=q*L;s1=x<ph.u*c.on*26?(0.62+0.125*x)*(0.7+0.6*((i*0.37)%1))*Math.min(1,(1-q)*4):0;}
      else if(ph.s===1&&i<14){x=q*(1+2.2*ph.u);s1=0.32*ph.u*(1-q)+0.05;}
      else if(ph.s===0&&ph.n>=0&&ph.left>c.T-c.on-0.7&&t>c.T-(c.off||0)-0.1){var dn=(c.T-c.on-ph.left)/0.7;x=(dn+(1-dn)*q)*L;s1=(0.45+0.085*x)*0.8*(1-dn);}
      var sw=i*2.4+t*3,rr=(0.35+0.06*x)*((i*0.29)%1);
      hzO.position.set(Math.cos(sw)*rr,0.95+Math.sin(sw)*rr,0.7+x);hzO.rotation.set(i+t*3,i*2,t*2);hzO.scale.setScalar(Math.max(0.0001,s1));hzO.updateMatrix();h.puff.setMatrixAt(i,hzO.matrix);
    }
    h.puff.instanceMatrix.needsUpdate=true;
    h.gl.material.opacity=on?0.5:0.10+0.4*ph.u;h.gl.scale.setScalar(on?4.5:2.2+1.6*ph.u);h.puff.material.uniforms.a.value=on?1:0.8;
    hzCue(h,ph,c.say||'Geyser building! Keep out of the lane, or ride it',function(s){if(s===2)hzSnd(function(){var v=nearV(h.x,h.z);burstN(c.on,0.38*v,700,1900,0.7);tone(70,0.6,'sine',0.25*v,40);});});
  },
  avoid:function(h,c,p,v){
    var ph=hzPh(c);if(ph.s===0||(ph.s===1&&ph.left>1.1))return v;
    var j=hzJet(h,p.pos.x+p.vel.x*0.3,p.pos.z+p.vel.z*0.3),w=j.w+0.9,al=v.x*h.dx+v.z*h.dz;
    if(!D.lock&&al>0.45)return v; /* it is going our way: ride it */
    if(j.s<-0.5||j.s>h.len+1)return v;
    var sd=j.l<0?-1:1,nx=-h.dz*sd,nz=h.dx*sd;
    if(Math.abs(j.l)<w)return V(nx+v.x*0.2,nz+v.z*0.2);
    if(Math.abs(j.l)<w+1&&v.x*nx+v.z*nz<-0.2){var q=v.x*nx+v.z*nz;return V(v.x-nx*q-p.vel.x*0.2,v.z-nz*q-p.vel.z*0.2);}
    return v;
  }
};

/* --- boom: {k:'arm', x,z the hub, len, w turning speed (sign sets the way), a0, n arms} --- */
function hzArmA(c,i,ahead){return (c.a0||0)+c.w*(t+(ahead||0))+i*6.2832/(c.n||1);}
/* nearest point of arm i to (x,z): returns distance, side normal, how far out */
function hzArmD(h,c,i,x,z,ahead){
  var a=hzArmA(c,i,ahead),ax=Math.cos(a),az=Math.sin(a),rx=x-c.x,rz=z-c.z,s=Math.max(0,Math.min(c.len,rx*ax+rz*az)),qx=rx-ax*s,qz=rz-az*s;
  return {d:Math.hypot(qx,qz),s:s,x:qx,z:qz,ax:ax,az:az};
}
HAZ.arm={
  setup:function(h,c){
    h.g.position.set(c.x,0,c.z);var i,k,L=c.len,n=c.n||1,parts=[],dir=c.w<0?-1:1,A=0.75,q=[],s,hot=(LV.sec||0)===2,m1=hot?0x8a4a30:0x7c8ca0,m2=hot?0x3a2a28:0x3d4a5c;
    h.turn=new THREE.Group();h.g.add(h.turn);
    parts.push([new THREE.CylinderGeometry(0.95,1.15,2.0,16),m2,0,0.9,0],[new THREE.CylinderGeometry(1.2,1.2,0.35,18),0xe0a020,0,1.0,0],[new THREE.CylinderGeometry(0.5,0.75,0.9,14),m1,0,2.2,0],[hzBox(1.6,0.9,1.0),m1,0,-0.4,0,0.4,0.6,0.2]);
    for(i=0;i<n;i++){var a=i*6.2832/n,ca=Math.cos(a),sa=Math.sin(a);
      var put=function(g,col,x,y,z,rz){parts.push([g,col,x*ca-z*sa,y,x*sa+z*ca,0,-a,rz||0]);};
      for(k=-1;k<=1;k+=2){put(hzBox(L-0.6,0.2,0.2),m1,L/2+0.1,1.0+0.42*k,0.34);put(hzBox(L-0.6,0.2,0.2),m1,L/2+0.1,1.0+0.42*k,-0.34);}
      for(k=0;k<Math.floor(L/1.1);k++)put(hzBox(0.14,1.15,0.14),m2,1.2+k*1.1,1.0,k%2?0.34:-0.34,k%2?0.75:-0.75);
      /* striped head: the end that hurts */
      for(k=0;k<3;k++)put(hzBox(0.42,1.25,1.15),k%2?0x15161c:0xffb01c,L-1.0+k*0.42,1.0,0);
      put(hzLump(0.62,9),m2,L+0.15,1.0,0,1);
      for(s=0;s<6;s++){var b0=a+dir*(0.05+A*s/6),b1=a+dir*(0.05+A*(s+0.82)/6),r0=1.6,r1=L+0.5;q.push([Math.cos(b0)*r0,Math.sin(b0)*r0],[Math.cos(b0)*r1,Math.sin(b0)*r1],[Math.cos(b1)*r0,Math.sin(b1)*r0],[Math.cos(b1)*r1,Math.sin(b1)*r1]);}
    }
    h.turn.add(hzMerge(parts));
    /* the wedge it is about to sweep, and the edge of its reach */
    h.fan=new THREE.Mesh(hzQuads(q),hzFlat(0xffa21c,0.22));h.fan.position.y=0.05;h.turn.add(h.fan);
    h.ring=new THREE.Mesh(new THREE.RingGeometry(L+0.56,L+0.64,72),hzFlat(0xffa21c,0.4));h.ring.rotation.x=-Math.PI/2;h.ring.position.y=0.05;h.g.add(h.ring);
  },
  step:function(h,c,dt){
    var i,k,p,q,n=c.n||1,b,j;h.cd=(h.cd||0)-dt;
    for(k=0;k<n;k++){
      for(i=0;i<=players.length;i++){
        b=i<players.length?players[i]:D;if(i<players.length?b.respawn>0:!hzLive())continue;
        q=hzArmD(h,c,k,b.pos.x,b.pos.z);var min=b.r+(q.s>c.len-1.4?0.62:0.4);if(q.d>=min||q.d<1e-4)continue;
        var nx=q.x/q.d,nz=q.z/q.d,wx=-q.az*c.w*q.s,wz=q.ax*c.w*q.s; /* how fast that part of the arm is moving */
        b.pos.x+=nx*(min-q.d);b.pos.z+=nz*(min-q.d);
        var rv=(wx-b.vel.x)*nx+(wz-b.vel.z)*nz;if(rv<=0)continue;
        if(b===D){j=Math.min(2.8,rv*1.1)*hzGem(nx,nz);D.vel.x+=nx*j;D.vel.z+=nz*j;if(rv>1&&h.cd<=0){h.cd=0.6;if(LV.hp&&LV.jobs)gemHurt('The boom hit it!');doFx(3,D.pos.x-nx*D.r,1,D.pos.z-nz*D.r);}}
        else{j=rv*(1+0.9*hzSuit(b));b.vel.x+=nx*j;b.vel.z+=nz*j;if(rv>2&&h.cd<=0){h.cd=0.4;tellP(b,'Batted by the boom!',0.8,0.1);doFx(5,b.pos.x,1,b.pos.z);}}
      }
      for(i=0;i<players.length;i++){p=players[i];if(!p.rope||p.respawn>0)continue;
        /* does the rope cross the arm? */
        var an=ropeAnchor(p),a=hzArmA(c,k),ax=Math.cos(a),az=Math.sin(a),s0=-(p.pos.x-c.x)*az+(p.pos.z-c.z)*ax,s1=-(an[0]-c.x)*az+(an[1]-c.z)*ax;if(s0*s1>=0)continue;
        var u=s0/(s0-s1),cx=p.pos.x+(an[0]-p.pos.x)*u-c.x,cz=p.pos.z+(an[1]-p.pos.z)*u-c.z,al=cx*ax+cz*az;
        if(al>0.8&&al<c.len+0.4){release(p);doFx(4,cx+c.x,1,cz+c.z);tellP(p,'The boom cut your rope!',0.3,0);}}
    }
    for(i=0;i<players.length;i++)if(players[i].respawn<=0)collideStatic(players[i],c.x,c.z,1.15,0.3);
    if(hzLive())collideStatic(D,c.x,c.z,1.15,0.2);
  },
  sync:function(h,c,dt){
    h.turn.rotation.y=-hzArmA(c,0);
    var m=ME(),d=Math.hypot(m.pos.x-c.x,m.pos.z-c.z),g=Math.hypot(D.pos.x-c.x,D.pos.z-c.z)-D.r,near=Math.max(0,1-Math.max(0,Math.min(d,g)-c.len)/5);
    h.fan.material.opacity=0.16+0.2*near;h.ring.material.opacity=0.25+0.4*near;
    if(near>0&&state==='play'&&!h.told&&toastT<=0.5){h.told=true;toast(c.say||'That boom keeps turning. Go through just behind it',2.8);}
    var s=Math.floor(hzArmA(c,0)/6.2832*(c.n||1));if(s!==h.was){h.was=s;if(t>1)hzSnd(function(){var v=nearV(c.x,c.z);tone(64,0.7,'triangle',0.2*v,52);});}
  },
  avoid:function(h,c,p,v){
    var k,q,T;if(Math.hypot(p.pos.x-c.x,p.pos.z-c.z)>c.len+4)return v;
    for(k=0;k<(c.n||1);k++)for(T=0.15;T<1.0;T+=0.2){
      var x=p.pos.x+(p.vel.x+v.x*3*T)*T,z=p.pos.z+(p.vel.z+v.z*3*T)*T;q=hzArmD(h,c,k,x,z,T);
      if(q.d>1.35)continue;
      var ox=p.pos.x-c.x,oz=p.pos.z-c.z,l=Math.hypot(ox,oz)||1,sg=c.w<0?-1:1,tx=-oz/l*sg,tz=ox/l*sg,ahead=q.x*tx+q.z*tz;
      ox/=l;oz/=l;
      if(l>c.len*0.62)return V(ox+tx*0.4,oz+tz*0.4);          /* near the tip: get outside */
      if(ahead<0)return V(-tx,-tz);                          /* it has just gone past: wait */
      return V(tx*0.9+ox*0.5,tz*0.9+oz*0.5);                 /* close in: outrun it, going outwards */
    }
    return v;
  }
};

/* --- scrap magnet: {k:'mag', x,z, R reach, T,on,off, flip, f} --- */
function hzSign(c,ph){return c.flip&&(ph.n&1)?-1:1;}
HAZ.mag={
  setup:function(h,c){
    h.g.position.set(c.x,0,c.z);var parts=[[hzLump(1.15,c.x),0x4a3a36,0,0.9,0]],i,a;
    for(i=0;i<3;i++)parts.push([new THREE.TorusGeometry(1.22-0.12*Math.abs(i-1),0.17,8,26),0xc8702c,0,0.35+i*0.55,0,Math.PI/2,0,0]);
    for(i=0;i<9;i++){a=i*2.4;parts.push([hzBox(0.25+0.2*(i%3),0.18,1.1+0.3*(i%2)),i%3?0x77736e:0x3a3430,Math.cos(a)*1.35,0.2+0.18*i,Math.sin(a)*1.35,i,i*1.7,0]);}
    parts.push([new THREE.CylinderGeometry(0.62,0.78,1.9,14),0x3a3430,0,0.95,0],[new THREE.CylinderGeometry(0.34,0.62,0.5,14),0x9a958e,0,2.15,0],[new THREE.SphereGeometry(0.3,12,8),0xff5fae,0,2.5,0,0,0,0,KM.dim]);
    h.core=hzMerge(parts);h.g.add(h.core);
    h.disc=new THREE.Mesh(new THREE.CircleGeometry(c.R,56).rotateX(-Math.PI/2),hzFieldMat());h.disc.material.uniforms.R.value=c.R;h.disc.position.y=0.03;h.g.add(h.disc);
    h.gl=mkGlow(0xff3fa0,4,0.2);h.gl.position.y=1.2;h.g.add(h.gl);
  },
  step:function(h,c,dt){
    var i,p,ph=hzPh(c),sg=hzSign(c,ph),k=c.f||1;
    for(i=0;i<=players.length;i++){
      p=i<players.length?players[i]:D;if(i<players.length?p.respawn>0:!hzLive())continue;
      if(ph.s===2){var dx=c.x-p.pos.x,dz=c.z-p.pos.z,d=Math.hypot(dx,dz)||1,q=1-d/c.R;
        if(q>0){q=Math.min(1,0.25+q);if(p===D)hzPush(D,dx/d*sg,dz/d*sg,1.7*q*k,2.8,dt);else hzPush(p,dx/d*sg,dz/d*sg,11*q*k*hzSuit(p),7,dt);}}
      collideStatic(p,c.x,c.z,1.45,0.2);
    }
  },
  sync:function(h,c,dt){
    var ph=hzPh(c),sg=hzSign(c,ph),on=ph.s===2,col=sg>0?0xff2f93:0x2fa8ff,i,u;
    var U=h.disc.material.uniforms;U.c.value.setHex(col);h.gl.material.color.setHex(col);h.op=(h.op||0)+((on?0.95:(ph.s===1?0.25+0.45*ph.u:0.16))-(h.op||0))*Math.min(1,6*dt);U.o.value=h.op;h.sc=(h.sc||0)+dt*(on?1.5:0.35)*(sg>0?1:-1);U.s.value=((h.sc%1)+1)%1;
    h.gl.material.opacity=on?0.9:0.15+0.5*ph.u;h.gl.scale.setScalar(on?4.5+(CALM?0:Math.sin(t*20)*0.3):2.4+1.6*ph.u);h.core.rotation.y=t*0.25;
    hzCue(h,ph,c.say||'Magnet waking! Pink rings pull you in',function(s){if(s===2)hzSnd(function(){var v=nearV(c.x,c.z);tone(sg>0?150:70,c.on,'sawtooth',0.07*v,sg>0?70:150);});});
  },
  avoid:function(h,c,p,v){
    var ph=hzPh(c),dx=p.pos.x-c.x,dz=p.pos.z-c.z,d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;
    if(d<3&&v.x*dx+v.z*dz<0){var s=(-dz*v.x+dx*v.z)<0?-1:1;return V(-dz*s+dx*0.5,dx*s+dz*0.5);}
    if(d>c.R+1||hzSign(c,ph)<0||ph.s===0||(ph.s===1&&ph.left>0.8))return v;
    var k=0.55+0.5*(1-d/c.R);return V(v.x+dx*k,v.z+dz*k);
  }
};

/* --- star flare: {k:'flare', a:[where it shines from, one for each flare in turn; 0 = beyond the ship, 1.57 = the right], T,on,off,f} --- */
function hzSun(c,n){var a=c.a[((n%c.a.length)+c.a.length)%c.a.length];return V(Math.sin(a),-Math.cos(a));}
/* is (x,z) in the shade of the rock, the ship or (for a person) the diamond? */
function hzShade(x,z,s,gem){
  function by(cx,cz,r){var rx=cx-x,rz=cz-z,al=rx*s.x+rz*s.z;return al>0&&Math.abs(rx*s.z-rz*s.x)<r;}
  return by(0,0,RR)||by(SH.x,SH.z,SH.r)||(gem&&!D.falling&&by(D.pos.x,D.pos.z,D.r+0.35));
}
HAZ.flare={
  setup:function(h,c){
    h.burn=[0,0,0];
    h.floor=new THREE.Mesh(new THREE.PlaneGeometry(110,110).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:GLOW,color:0xff5a10,transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false,blending:THREE.AdditiveBlending}));h.floor.position.y=-0.35;h.g.add(h.floor);
    /* cool strips of shade, brighter at the edges so the line you must reach is clear */
    var g=hzQuads([[-0.5,0],[0.5,0],[-0.5,1],[0.5,1]]);
    h.sh=new THREE.InstancedMesh(g,hzShadeMat(0),3);h.sh.position.y=-0.2;h.sh.frustumCulled=false;h.sh.renderOrder=1;h.g.add(h.sh);
    h.ed=new THREE.InstancedMesh(g,hzShadeMat(1),6);h.ed.position.y=0.02;h.ed.frustumCulled=false;h.ed.renderOrder=2;h.g.add(h.ed);
    h.st=new THREE.InstancedMesh(hzBox(0.035,0.035,1),hzFlat(0xff9a40,0.5,true),70);h.st.frustumCulled=false;h.g.add(h.st);
    h.sun=mkGlow(0xff8a30,20,0);h.g.add(h.sun);h.hot=mkGlow(0xfff0c0,8,0);h.g.add(h.hot);
  },
  step:function(h,c,dt){
    var i,p,ph=hzPh(c),s,k=c.f||1;if(ph.s!==2){h.burn=[0,0,0];return;}
    s=hzSun(c,ph.n);
    for(i=0;i<players.length;i++){p=players[i];if(p.respawn>0||hzShade(p.pos.x,p.pos.z,s,true))continue;
      hzPush(p,-s.x,-s.z,17*k*hzSuit(p),9,dt);h.burn[i]+=dt;
      if(p.rope&&h.burn[i]>0.5+0.35*upv(p,'suit')){release(p);doFx(4,p.pos.x,1,p.pos.z);tellP(p,'The flare burnt your rope!',0.4,0);}
      else if(!h.burn['s'+ph.n+i]){h.burn['s'+ph.n+i]=1;tellP(p,'Get into the blue shade!',0.3,0);}}
    if(hzLive()&&!hzShade(D.pos.x,D.pos.z,s,false))hzPush(D,-s.x,-s.z,1.0*k,2.4,dt);
  },
  sync:function(h,c,dt){
    var ph=hzPh(c),s=hzSun(c,ph.n),on=ph.s===2,i,w=ph.s?1:0,e=ph.s===1?ph.u:(on?1:0),ry=Math.atan2(-s.x,-s.z),live=on||ph.s===1;
    h.floor.material.opacity=on?0.24:0.09*e;h.sh.material.uniforms.o.value=live?0.35+0.65*e:0;h.ed.material.uniforms.o.value=live?0.35+0.65*e:0;h.k=(h.k||0)+((on?1:0)-(h.k||0))*Math.min(1,5*dt);sun.color.setRGB(1,0.88-0.40*h.k,0.72-0.55*h.k);sun.intensity=WLS[wlSec].sun[1]*(1+0.5*h.k);
    h.floor.visible=h.sh.visible=h.ed.visible=h.sun.visible=h.hot.visible=live;h.st.visible=on;
    if(live){
      h.sun.position.set(s.x*62,7,s.z*62);h.sun.scale.setScalar(on?72:14+30*e);h.sun.material.opacity=on?1:0.35+0.5*e;
      h.hot.position.copy(h.sun.position);h.hot.scale.setScalar(on?34:6+12*e);h.hot.material.opacity=0.5+0.5*e;
      var B=[[0,0,RR,30],[SH.x,SH.z,SH.r,14],[D.pos.x,D.pos.z,D.r+0.35,D.lock||D.falling?0:9]];
      for(i=0;i<3;i++){var b=B[i],L=Math.max(0.001,b[3]);
        hzO.rotation.set(0,ry,0);hzO.position.set(b[0],0,b[1]);hzO.scale.set(b[2]*2,1,L);hzO.updateMatrix();h.sh.setMatrixAt(i,hzO.matrix);
        for(var q=-1;q<=1;q+=2){hzO.position.set(b[0]+s.z*b[2]*q,0,b[1]-s.x*b[2]*q);hzO.scale.set(0.5,1,L);hzO.updateMatrix();h.ed.setMatrixAt(i*2+(q>0?1:0),hzO.matrix);}}
      h.sh.instanceMatrix.needsUpdate=h.ed.instanceMatrix.needsUpdate=true;
    }
    if(on){for(i=0;i<70;i++){var r1=(i*0.618)%1,r2a=(i*0.377)%1,al=(1-((r2a+t*(CALM?0.5:1.1))%1)*2)*34,ac=(r1-0.5)*56-0,cz0=D.pos.z*0.6,x=s.x*al-s.z*ac,z=s.z*al+s.x*ac+cz0;
        hzO.position.set(x,-0.5+3.6*((i*0.71)%1),z);hzO.rotation.set(0,ry,0);hzO.scale.set(1,1,hzShade(x,z,s,true)||Math.hypot(x,z)<RR?0.0001:4.5);hzO.updateMatrix();h.st.setMatrixAt(i,hzO.matrix);}
      h.st.instanceMatrix.needsUpdate=true;}
    hzCue(h,ph,c.say||'Flare coming! Get into the blue shade',function(s2){if(s2===1)sfx('warn');if(s2===2){hzSnd(function(){burstN(c.on,0.4,300,1400,0.6,'lowpass');tone(55,c.on,'sawtooth',0.08,110);});shake=Math.max(shake,0.35);}});
  },
  avoid:function(h,c,p,v){
    var ph=hzPh(c);if(ph.s===0||(ph.s===1&&ph.left>2.0))return v;
    var s=hzSun(c,ph.n),x=p.pos.x+p.vel.x*0.25,z=p.pos.z+p.vel.z*0.25;
    if(hzShade(x,z,s,true)&&hzShade(p.pos.x,p.pos.z,s,true)){
      /* in the shade: carry on, but do not step out of it */
      if(hzShade(x+v.x*1.6,z+v.z*1.6,s,true))return v;return V(-p.vel.x*0.4,-p.vel.z*0.4);
    }
    /* the nearest strip of shade: straight across the light, or round behind the gem */
    var B=[[0,0,RR]],i,best=null,bd=1e9;B.push([SH.x,SH.z,SH.r]);if(!D.lock&&!D.falling)B.push([D.pos.x,D.pos.z,D.r]);
    for(i=0;i<B.length;i++){var b=B[i],rx=p.pos.x-b[0],rz=p.pos.z-b[1],al=-(rx*s.x+rz*s.z),ac=rx*s.z-rz*s.x,need=Math.max(0,b[2]+0.9-al),in_=Math.sign(ac)*Math.max(0,Math.abs(ac)-b[2]+0.7),tx=-s.x*need-s.z*in_,tz=-s.z*need+s.x*in_,d=Math.hypot(tx,tz);
      if(d<bd){bd=d;best=V(tx/(d||1),tz/(d||1));}}
    if(bd>9)return ph.s===2?V(s.x+v.x*0.3,s.z+v.z*0.3):v; /* too far: lean into it */
    return V(best.x-p.vel.x*0.1,best.z-p.vel.z*0.1);
  }
};
