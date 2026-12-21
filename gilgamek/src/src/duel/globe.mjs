// Mars as a globe you can spin: the start of the game. Drag to rotate, tap a region to pick it.
// The surface is drawn by a shader (no image files): rust and dark plains, polar caps, the Tharsis volcanoes, craters,
// the Valles Marineris canyon system and the Hellas basin, with relief shaded from a height field, seen from orbit.
import * as T from 'three'
const {sin,cos,PI,min,max,abs,atan,tan,asin}=Math
const dir=(lat,lon)=>{const a=lat*PI/180,b=lon*PI/180;return new T.Vector3(cos(a)*cos(b),sin(a),-cos(a)*sin(b))}
const STATE=[0xff5a4a,0x7fe0cf,0xffd070]
export function createGlobe(canvas,tagBox,regions,onPick){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,200),tilt=new T.Group(),spin=new T.Group();scene.add(tilt);tilt.add(spin)
 const sun=new T.Vector3(-.42,.62,.66).normalize()
 const NOISE=`
  float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
   return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
              mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
  float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`
 // deep red space behind the planet
 scene.add(new T.Mesh(new T.SphereGeometry(90,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 P;void main(){P=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:NOISE+`varying vec3 P;void main(){float n=fbm3(P*2.2+4.),m=fbm3(P*5.+9.);
   vec3 c=vec3(.035,.012,.016)+vec3(.2,.035,.02)*smoothstep(.42,.8,n)*(.45+.55*m)*smoothstep(-.9,.5,P.y);gl_FragColor=vec4(c,1.);}`})))
 const mat=new T.ShaderMaterial({uniforms:{sun:{value:sun},volc:{value:[dir(18,226),dir(11,256),dir(1,247),dir(-9,239)]},hellas:{value:dir(-42,70)},spin:{value:new T.Matrix3()}},
  vertexShader:`varying vec3 P;void main(){P=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:NOISE+`
  varying vec3 P;uniform vec3 sun,hellas;uniform vec3 volc[4];uniform mat3 spin;
  // how deep the great canyon cuts at a point: a main trough, a parallel one and side branches
  float canyon(vec3 p){
   float lat=asin(p.y),lon=atan(-p.z,p.x),u=lon+1.03,along=1.-smoothstep(.36,.6,abs(u));
   float w=fbm3(p*9.)-.5,mid=-.2+.07*sin(u*4.)+.05*w;
   float a=smoothstep(.03+.02*sin(u*7.+1.),.006,abs(lat-mid));
   float b=smoothstep(.016,.004,abs(lat-mid-.06-.03*sin(u*5.)))*(1.-smoothstep(.1,.32,abs(u+.05)));
   float c=smoothstep(.07,.0,abs(lat-mid+.02))*smoothstep(.6,.75,noise(p*26.))*.7;
   float chaos=smoothstep(.16,.02,length(vec2(u-.42,lat-mid-.03)))*smoothstep(.45,.7,noise(p*30.));
   return max(max(a,b),max(c,chaos))*along;}
  float craters(vec3 p,float f,float keep){vec3 q=p*f,cell=floor(q)+.5;vec3 o=(vec3(hash(cell),hash(cell+3.),hash(cell+7.))-.5)*.5;
   float d=length(q-cell-o),r=.12+.16*hash(cell+21.),on=step(keep,hash(cell+13.));
   return on*(smoothstep(r*1.25,r,d)*.5-smoothstep(r,r*.55,d)*1.);}
  float height(vec3 p){
   float h=fbm(p*3.2+1.7)*.9+fbm3(p*14.)*.16;
   h-=canyon(p)*1.5;h+=craters(p,6.,.78)*.55+craters(p,15.,.84)*.28;
   for(int i=0;i<4;i++){float a=acos(clamp(dot(p,volc[i]),-1.,1.)),r=i==0?.1:.06;h+=smoothstep(r,0.,a)*.55-smoothstep(r*.2,r*.08,a)*.3;}
   h-=smoothstep(.22,.1,acos(clamp(dot(p,hellas),-1.,1.)))*.5;
   return h;}
  void main(){
   vec3 p=normalize(P);
   float n=fbm(p*1.9+3.),m=fbm(p*4.7+11.),fine=fbm3(p*22.);
   vec3 dark=vec3(.26,.1,.08),rust=vec3(.74,.3,.15),pale=vec3(.93,.58,.34);
   vec3 c=mix(rust,pale,smoothstep(.42,.7,m)*.6);
   c=mix(c,dark,smoothstep(.5,.66,n)*.8);c*=.86+.28*fine;
   float cy=canyon(p);c=mix(c,vec3(.2,.07,.06),cy*.75);
   float h=acos(clamp(dot(p,hellas),-1.,1.));c=mix(c,pale,smoothstep(.2,.1,h)*.45);
   for(int i=0;i<4;i++){float a=acos(clamp(dot(p,volc[i]),-1.,1.)),r=i==0?.1:.06;c=mix(c,pale*1.02,smoothstep(r,r*.4,a)*.55);}
   float cap=smoothstep(.86,.92,p.y+.07*(m-.5))+smoothstep(.93,.97,-p.y+.05*(m-.5));c=mix(c,vec3(.97,.95,.93),min(1.,cap));
   // relief: tilt the normal by the slope of the height field
   vec3 t1=normalize(cross(p,vec3(.0,1.,.001))),t2=cross(p,t1);float e=.004,h0=height(p);
   vec3 nb=normalize(p-(t1*(height(normalize(p+t1*e))-h0)+t2*(height(normalize(p+t2*e))-h0))/e*.045);
   vec3 N=normalize(spin*nb),G=normalize(spin*p);
   float l=dot(N,sun),g=dot(G,sun),day=smoothstep(-.12,.25,g),lit=max(0.,l)*.95+.05;
   c*=lit*day*1.25;
   c*=mix(.55,1.,pow(max(G.z,0.),.45));
   // thin air on the limb: warm on the day side, a cold line at the very edge
   float rim=1.-max(G.z,0.);c+=vec3(1.,.5,.26)*pow(rim,3.)*.5*day+vec3(.35,.5,.8)*pow(rim,9.)*.5*smoothstep(-.3,.3,g);
   gl_FragColor=vec4(pow(c,vec3(.9)),1.);}`})
 spin.add(new T.Mesh(new T.SphereGeometry(1,96,64),mat))
 scene.add(new T.Mesh(new T.SphereGeometry(1.035,64,40),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{sun:{value:sun}},
  vertexShader:`varying vec3 N,W;void main(){N=normalize(normalMatrix*normal);W=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 N,W;uniform vec3 sun;void main(){float a=smoothstep(.0,.3,-N.z)*(1.-smoothstep(.12,.34,-N.z))*smoothstep(-.35,.4,dot(W,sun));gl_FragColor=vec4(vec3(.95,.45,.25)*a*.5,1.);}`})))
 {const g=new T.BufferGeometry(),p=[];let s=91;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<700;i++){const u=r()*2-1,a=r()*6.283,k=Math.sqrt(1-u*u);p.push(60*k*cos(a),60*u,60*k*sin(a))}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));scene.add(new T.Points(g,new T.PointsMaterial({color:0xffe6cc,size:1.5,sizeAttenuation:false,transparent:true,opacity:.6})))}
 // region markers: a ring on the ground and a name that follows it
 const marks=regions.map((R,i)=>{
  const n=dir(R.lat,R.lon),ring=new T.Mesh(new T.RingGeometry(.05,.066,28),new T.MeshBasicMaterial({color:STATE[0],side:T.DoubleSide})),dot=new T.Mesh(new T.CircleGeometry(.02,16),ring.material)
  for(const m of [ring,dot]){m.position.copy(n).multiplyScalar(1.006);m.lookAt(n.clone().multiplyScalar(2));spin.add(m)}
  const e=document.createElement('button');e.className='gtag';e.textContent=R.name;e.onclick=()=>onPick(i);tagBox.append(e)
  return {n,ring,e,state:0}})
 let yaw=2.2,pitch=.22,vel=.07,goal=null,dragging=false,w0=1,h0=1
 function resize(){
  w0=innerWidth;h0=innerHeight;const ratio=min(devicePixelRatio||1,2);renderer.setSize(Math.floor(w0*ratio),Math.floor(h0*ratio),false)
  cam.aspect=w0/h0;cam.updateProjectionMatrix()
  const half=cam.fov*PI/360,hx=atan(tan(half)*cam.aspect),fit=min(hx*.86,half*.5),d=1/sin(fit);cam.position.set(0,-.16*d*tan(half),d);cam.lookAt(0,-.16*d*tan(half),0)
 }
 const v=new T.Vector3(),ray=new T.Raycaster(),hit=new T.Sphere(new T.Vector3(),1),pts=new Map();let moved=0,downT=0
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);dragging=true;goal=null;moved=0;downT=performance.now();vel=0})
 canvas.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY])
  moved+=abs(dx)+abs(dy);const k=2.6/min(w0,h0);yaw+=dx*k;pitch=max(-1.2,min(1.2,pitch+dy*k));vel=vel*.6+dx*k*24})
 const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);dragging=pts.size>0
  if(moved>9||performance.now()-downT>500)return
  ray.setFromCamera({x:e.clientX/w0*2-1,y:1-e.clientY/h0*2},cam);if(!ray.ray.intersectSphere(hit,v))return
  spin.worldToLocal(v).normalize();let best=-1,bd=.3;marks.forEach((m,i)=>{const d=Math.acos(max(-1,min(1,m.n.dot(v))));if(d<bd){bd=d;best=i}});if(best>=0)onPick(best)}
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);dragging=pts.size>0})
 function frame(dt){
  if(goal){const dy=Math.atan2(sin(goal[0]-yaw),cos(goal[0]-yaw));yaw+=dy*min(1,dt*5);pitch+=(goal[1]-pitch)*min(1,dt*5)}
  else if(!dragging){yaw+=vel*dt;vel+=(.07*(vel<0?-1:1)-vel)*min(1,dt*1.2)}
  spin.rotation.y=yaw;tilt.rotation.x=pitch;scene.updateMatrixWorld(true);mat.uniforms.spin.value.setFromMatrix4(spin.matrixWorld)
  for(const m of marks){
   v.copy(m.n).applyMatrix4(spin.matrixWorld);const facing=v.z
   const s=v.clone().multiplyScalar(1.02).project(cam),on=facing>.18
   m.e.style.display=on?'':'none';if(on){m.e.style.transform=`translate(-50%,-135%) translate(${((s.x*.5+.5)*w0).toFixed(1)}px,${((.5-.5*s.y)*h0).toFixed(1)}px)`;m.e.style.opacity=min(1,(facing-.18)*5).toFixed(2)}
  }
  renderer.render(scene,cam)
 }
 resize()
 return {frame,resize,
  set(i,state,label){const m=marks[i];m.state=state;m.ring.material.color.setHex(STATE[state]);m.e.dataset.s=state;m.e.textContent=label||regions[i].name},
  // turn the planet so a region faces the viewer
  face(i){const n=marks[i].n;goal=[Math.atan2(-n.x,n.z),asin(n.y)*.8];vel=0},
  get yaw(){return yaw},set yaw(v){yaw=v}}
}
