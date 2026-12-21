// Mars as a globe you can spin: the start of the game. Drag to rotate, tap a region to pick it.
// The surface is NASA's own map of Mars, regraded (tools/mars-map.py), relit from its slopes, with thin dust haze and air on the limb.
import * as T from 'three'
import {noiseTexture} from '../ink.mjs'
const {sin,cos,PI,min,max,abs,atan,tan,asin}=Math
const dir=(lat,lon)=>{const a=lat*PI/180,b=lon*PI/180;return new T.Vector3(cos(a)*cos(b),sin(a),-cos(a)*sin(b))}
const STATE=[0xff5a4a,0x7fe0cf,0xffd070]
export function createGlobe(canvas,tagBox,regions,onPick,maps){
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
 // deep red space behind the planet, worked out per corner because it is only soft cloud
 scene.add(new T.Mesh(new T.SphereGeometry(90,72,48),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
  vertexShader:NOISE+`varying vec3 C;void main(){vec3 P=normalize(position);float n=fbm3(P*2.2+4.),m=fbm3(P*5.+9.);
   C=vec3(.035,.012,.016)+vec3(.2,.035,.02)*smoothstep(.42,.8,n)*(.45+.55*m)*smoothstep(-.9,.5,P.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 C;void main(){gl_FragColor=vec4(C,1.);}`})))
 const tex=(src,srgb)=>{const t=new T.Texture(),im=new Image();im.onload=()=>{t.needsUpdate=true};im.src=src;t.image=im;t.wrapS=T.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
 const mat=new T.ShaderMaterial({uniforms:{sun:{value:sun},spin:{value:new T.Matrix3()},map:{value:tex(maps[0])},relief:{value:tex(maps[1])},time:{value:0},noiseMap:{value:noiseTexture()}},
  vertexShader:`varying vec3 P;varying vec2 st;void main(){P=position;st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  uniform sampler2D noiseMap;float nz(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(noiseMap,(i+f*f*(3.-2.*f)+.5)/256.,-1.).r;}
  float nz3(vec2 p){return nz(p)*.57+nz(p*2.03+17.)*.29+nz(p*4.1+5.)*.14;}
  varying vec3 P;varying vec2 st;uniform vec3 sun;uniform mat3 spin;uniform sampler2D map,relief;uniform float time;
  void main(){
   vec3 p=normalize(P),east=normalize(cross(vec3(0.,1.,0.),p)+vec3(1e-5)),north=cross(p,east);
   vec3 c=texture2D(map,st).rgb;c=pow(c,vec3(1.45));float gy=dot(c,vec3(.3,.55,.15));c=mix(vec3(gy),c,mix(1.32,1.,smoothstep(.55,.9,gy)));c*=vec3(1.08,.93,.9);
   vec2 g=(texture2D(relief,st).rg-.5)*2.;
   // ground finer than the map, so the surface holds up when it is close
   vec2 q=st*vec2(256.,128.);float n0=nz3(q),nx=nz3(q+vec2(.45,0.)),ny=nz3(q+vec2(0.,.45));
   vec3 G=normalize(spin*p);float gl=dot(G,sun),low=1.-smoothstep(.05,.75,gl);
   vec2 s=g*(.62+.5*low)+vec2(nx-n0,ny-n0)*.55;
   vec3 N=normalize(spin*normalize(p-east*s.x-north*s.y));
   c*=.9+.22*n0;
   float day=smoothstep(-.1,.3,gl),lit=max(0.,dot(N,sun));
   // light goes red as the sun gets low
   vec3 light=mix(vec3(1.15,.55,.32),vec3(1.12,1.04,.95),smoothstep(.0,.55,gl));
   vec3 col=c*(lit*1.42+.035)*day*light;
   // thin dust streaming along the latitudes, and ice cloud near the caps
   float veil=nz3(st*vec2(16.,18.)+vec2(time*.02,0.));veil=smoothstep(.5,.78,veil);
   col=mix(col,vec3(.86,.56,.38)*day*max(0.,gl)*1.1,veil*.26);
   float ice=smoothstep(.5,.75,nz3(st*vec2(32.,14.)+9.))*smoothstep(.62,.9,abs(p.y));col=mix(col,vec3(.86,.84,.86)*day*max(0.05,gl)*1.1,ice*.4);
   float face=max(G.z,0.),rim=1.-face;
   col*=mix(.62,1.,pow(face,.4));
   col+=vec3(1.,.52,.28)*pow(rim,2.6)*.55*day+vec3(.42,.6,.95)*pow(rim,8.)*.75*smoothstep(-.25,.35,gl);
   col=col/(1.+.22*col);
   gl_FragColor=vec4(pow(max(col,0.),vec3(.7407)),1.);}`})
 spin.add(new T.Mesh(new T.SphereGeometry(1,96,64),mat))
 scene.add(new T.Mesh(new T.SphereGeometry(1.035,64,40),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{sun:{value:sun}},
  vertexShader:`varying vec3 N,W;void main(){N=normalize(normalMatrix*normal);W=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 N,W;uniform vec3 sun;void main(){float a=smoothstep(.0,.3,-N.z)*(1.-smoothstep(.12,.34,-N.z))*smoothstep(-.35,.4,dot(W,sun));gl_FragColor=vec4(vec3(.95,.5,.32)*a*.62,1.);}`})))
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
 canvas.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);if(out.drag){out.drag(dx);return}
  moved+=abs(dx)+abs(dy);const k=2.6/min(w0,h0);yaw+=dx*k;pitch=max(-1.2,min(1.2,pitch+dy*k));vel=vel*.6+dx*k*24})
 const up=e=>{if(!pts.has(e.pointerId))return;pts.delete(e.pointerId);dragging=pts.size>0
  if(out.drag||moved>9||performance.now()-downT>500)return
  ray.setFromCamera({x:e.clientX/w0*2-1,y:1-e.clientY/h0*2},cam);if(!ray.ray.intersectSphere(hit,v))return
  spin.worldToLocal(v).normalize();let best=-1,bd=.3;marks.forEach((m,i)=>{const d=Math.acos(max(-1,min(1,m.n.dot(v))));if(d<bd){bd=d;best=i}});if(best>=0)onPick(best)}
 canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);dragging=pts.size>0})
 function frame(dt){
  if(goal){const dy=Math.atan2(sin(goal[0]-yaw),cos(goal[0]-yaw));yaw+=dy*min(1,dt*5);pitch+=(goal[1]-pitch)*min(1,dt*5)}
  else if(!dragging){yaw+=vel*dt;vel+=(.07*(vel<0?-1:1)-vel)*min(1,dt*1.2)}
  spin.rotation.y=yaw;tilt.rotation.x=pitch;scene.updateMatrixWorld(true);mat.uniforms.spin.value.setFromMatrix4(spin.matrixWorld);mat.uniforms.time.value+=dt
  for(const m of marks){
   v.copy(m.n).applyMatrix4(spin.matrixWorld);const facing=v.z
   const s=v.clone().multiplyScalar(1.02).project(cam),on=facing>.18
   m.e.style.display=on?'':'none';if(on){m.e.style.transform=`translate(-50%,-135%) translate(${((s.x*.5+.5)*w0).toFixed(1)}px,${((.5-.5*s.y)*h0).toFixed(1)}px)`;m.e.style.opacity=min(1,(facing-.18)*5).toFixed(2)}
  }
  renderer.render(scene,cam)
 }
 resize()
 const out={frame,resize,renderer,drag:null,mapReady:()=>mat.uniforms.map.value.image.complete&&mat.uniforms.relief.value.image.complete,
  set(i,state,label){const m=marks[i];m.state=state;m.ring.material.color.setHex(STATE[state]);m.e.dataset.s=state;m.e.textContent=label||regions[i].name},
  // turn the planet so a region faces the viewer
  face(i){const n=marks[i].n;goal=[Math.atan2(-n.x,n.z),asin(n.y)*.8];vel=0},
  get yaw(){return yaw},set yaw(v){yaw=v}}
 return out
}
