// Mars as a globe you can spin: the start of the game. Drag to rotate, tap a region to pick it.
// The surface is drawn by a shader (no image files): rust and dark plains, polar caps, the Tharsis volcanoes,
// the Valles Marineris scar and the Hellas basin, lit in flat bands with an inked edge to sit with the battle's look.
import * as T from 'three'
const {sin,cos,PI,min,max,abs,atan,tan,asin}=Math
const dir=(lat,lon)=>{const a=lat*PI/180,b=lon*PI/180;return new T.Vector3(cos(a)*cos(b),sin(a),-cos(a)*sin(b))}
const STATE=[0xff5a4a,0x7fe0cf,0xffd070]
export function createGlobe(canvas,tagBox,regions,onPick){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:location.search.includes('capture')})
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(30,1,.1,200),tilt=new T.Group(),spin=new T.Group();scene.add(tilt);tilt.add(spin)
 scene.background=new T.Color(0x150d16)
 const sun=new T.Vector3(.62,.32,.72).normalize()
 const mat=new T.ShaderMaterial({uniforms:{sun:{value:sun},volc:{value:[dir(18,226),dir(11,256),dir(1,247),dir(-9,239)]},hellas:{value:dir(-42,70)}},
  vertexShader:`varying vec3 P,N;void main(){P=position;N=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec3 P,N;uniform vec3 sun,hellas;uniform vec3 volc[4];
  float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
   return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
              mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}
  void main(){
   vec3 p=normalize(P);
   float n=fbm(p*2.1+3.),m=fbm(p*4.7+11.),fine=fbm(p*16.);
   vec3 dark=vec3(.44,.2,.14),rust=vec3(.82,.43,.22),pale=vec3(.95,.66,.4);
   vec3 c=mix(dark,rust,smoothstep(.36,.56,n));c=mix(c,pale,smoothstep(.5,.72,m)*.55);c*=.88+.24*fine;
   float lat=asin(p.y),lon=atan(-p.z,p.x);
   // Valles Marineris: a dark scar a little south of the equator
   float scar=smoothstep(.034,.008,abs(lat+.2+.05*sin(lon*5.)+.03*(fine-.5)))*(1.-smoothstep(.34,.52,abs(lon+1.03)));
   c=mix(c,vec3(.27,.11,.1),scar*.85);
   // the Tharsis volcanoes: pale shields with a dark caldera
   for(int i=0;i<4;i++){float a=acos(clamp(dot(p,volc[i]),-1.,1.)),r=i==0?.085:.05;
    c=mix(c,pale*1.04,smoothstep(r,r*.45,a)*.8);c=mix(c,dark*.8,smoothstep(r*.2,r*.1,a));}
   // Hellas: a wide pale basin with a darker rim
   float h=acos(clamp(dot(p,hellas),-1.,1.));c=mix(c,pale,smoothstep(.2,.12,h)*.5);c=mix(c,dark,smoothstep(.03,.0,abs(h-.21))*.35);
   // small craters
   vec3 q=p*9.;vec3 cell=floor(q)+.5;float cd=length(q-cell-(vec3(hash(cell),hash(cell+3.),hash(cell+7.))-.5)*.5);
   float pick=step(.72,hash(cell+13.));c=mix(c,dark*.9,pick*smoothstep(.2,.17,cd)*(1.-smoothstep(.13,.16,cd))*.6+pick*smoothstep(.13,.1,cd)*.18);
   // polar caps
   c=mix(c,vec3(.97,.94,.9),smoothstep(.88,.93,abs(p.y)+.06*(m-.5)));
   // flat bands of light and an inked edge
   float l=dot(N,sun),band=smoothstep(-.06,.0,l)*.5+smoothstep(.22,.27,l)*.28+smoothstep(.58,.63,l)*.22;
   c=mix(c*vec3(.2,.13,.2),c,band);
   float rim=1.-max(N.z,0.);c=mix(c,vec3(.1,.06,.1),smoothstep(.9,.96,rim));
   gl_FragColor=vec4(c,1.);}`})
 spin.add(new T.Mesh(new T.SphereGeometry(1,96,64),mat))
 // thin haze round the limb
 scene.add(new T.Mesh(new T.SphereGeometry(1.045,64,40),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec3 N;void main(){N=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 N;void main(){float a=pow(max(0.,-N.z),.0)*smoothstep(.0,.55,-N.z)*(1.-smoothstep(.2,.6,-N.z));gl_FragColor=vec4(vec3(1.,.55,.3)*a*.45,1.);}`})))
 {const g=new T.BufferGeometry(),p=[];let s=91;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
  for(let i=0;i<500;i++){const u=r()*2-1,a=r()*6.283,k=Math.sqrt(1-u*u);p.push(60*k*cos(a),60*u,60*k*sin(a))}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));scene.add(new T.Points(g,new T.PointsMaterial({color:0xfff0d2,size:1.6,sizeAttenuation:false,transparent:true,opacity:.7})))}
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
  const half=cam.fov*PI/360,hx=atan(tan(half)*cam.aspect),fit=min(hx*.9,half*.62);cam.position.set(0,0,1/sin(fit));cam.lookAt(0,0,0)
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
  spin.rotation.y=yaw;tilt.rotation.x=pitch;scene.updateMatrixWorld(true)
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
