import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {refs,pose,stride} from './motion.mjs'
import {land,ground} from './world.mjs'
import {ink} from './ink.mjs'
const capture=location.search.includes('capture'),PI=Math.PI,{sin,cos,atan2,min,max,abs,exp,hypot,sqrt}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),smooth=x=>sat(x)**2*(3-2*sat(x)),ranged=(t,a,b)=>smooth((t-a)/(b-a)),lerp=(a,b,t)=>a*(1-t)+b*t
const vec=(a,b,u)=>a.clone().lerp(b,u),mod=a=>atan2(sin(a),cos(a))
const rand=n=>{let v=sin(n*75.391+2.4)*37491.13;return v-Math.floor(v)}
const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:capture})
document.body.prepend(renderer.domElement)
const world=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.28,370)
const paper=ink(renderer,world,cam),mars=new T.Group()
world.add(mars);land(mars,paper)
const gltf=new GLTFLoader(),actors=[],inked=[],lens=27
let hero,mode='film',t=0,playing=true,elapsed=0,rotation=.761,elevation=.329,zoom=1,drag=null,camPoint=V(),timescale=1
let player={p:V(),ang:0,walk:0,phase:0},events=[],destroyed=[100,100,100,100],hits=[0,0,0,0],targets=[1,2,3],shots=[]
const timeline=[[2.88,0,1,0],[4.26,1,0,-1],[6.05,0,1,1],[8.01,2,0,-1],[9.31,0,2,0],[11.23,2,0,-1],[12.71,0,2,1],[15.04,3,0,-1],[16.38,0,3,0],[18.35,0,3,0],[19.8,3,0,-1],[21.58,0,3,1]]
let hp=100,down=false,won=false,shotAt=-1,foeAt=4.3,autoTarget=1
const keys=new Set(),pad={x:0,y:0,fire:false}
let poly=new T.IcosahedronGeometry(1,0),cube=new T.BoxGeometry(),ray=new T.CylinderGeometry(.15,1,1,6,1,false).rotateX(PI/2),ball=new T.IcosahedronGeometry(1,1)
const pool=[],fxGroup=new T.Group();fxGroup.name='Ejecta';world.add(fxGroup)
let cursor=0,fxMemo=new Map()
const glowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 q;void main(){float s=max(1.-length(q),0.);gl_FragColor=vec4(1.,.43,.12,.61*s*s*s);}`})
const quad=new T.PlaneGeometry(2,2)
function halo(p,r){
 let o=fx(quad,0xffdd66,p,r)
 o.material=glowMat
}

function fx(g,color,point,x,y=x,z=x,direction=null,opacity=1,spin=0){
 let o=pool[cursor++]
 if(!o){o=new T.Mesh(g);fxGroup.add(o);pool.push(o)}
 let k=color+Math.floor(opacity*16)/32
 let m=fxMemo.get(k)
 if(!m){m=new T.MeshBasicMaterial({color:new T.Color().setHex(color,T.LinearSRGBColorSpace),transparent:opacity<.999,opacity:Math.floor(opacity*16)/16,depthWrite:opacity>=.999})
  if(color<0xf60000&&color!==0x4b222e){
 m.onBeforeCompile=sh=>{
 sh.vertexShader='varying float grade;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 grade=dot(normalize(mat3(modelMatrix)*normal),vec3(.61,.71,.38));`)
 sh.fragmentShader='varying float grade;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb*=.806+.19*step(-.05,grade)+.165*step(.43,grade);
 diffuseColor.rgb+=vec3(.117,.072,.05)*smoothstep(.65,.876,grade);`)
 }}
 fxMemo.set(k,m)}
 o.visible=true;o.material=m;o.geometry=g;o.position.copy(point);o.scale.set(x,y,z)
 if(direction)o.quaternion.setFromUnitVectors(V(0,0,1),direction);else o.rotation.set(spin*.64,spin,spin*.16)
 return o
}
function flash(p,dir,age,k=1){
 let f=sat(1-age/.186),q=(1-f)*2.3
 if(f>0){
 let h=p.clone().addScaledVector(dir,q+.32);halo(h,k*(2.9+f*3.8))
 fx(ray,0xff7428,h.clone().addScaledVector(dir,.12),k*f*1.45,k*f*1.45,3.96*f*k,dir)
 fx(poly,0xfff6c2,h,k*f*1.05,k*f*1.06,2.445*f*k,dir);fx(ray,0xffe57e,p.clone().addScaledVector(dir,.77),.34*f,.34*f,2.13,dir.clone().negate())
 for(let j=0;j<11;j++){
 let a=j*6.283/11,d=V(cos(a),sin(a),cos(a*4.5)).addScaledVector(dir,1.73).normalize()
 let w=f*.268*k
 fx(ray,j%2?0xffe481:0xfffbdb,h.clone().addScaledVector(d,(1.12+rand(j))*k*f),w,w,(1+rand(j)*2.73)*k*f,d)
 }}
 if(age<1.61)for(let i=0;i<8;i++){
  let p2=p.clone().addScaledVector(dir,.6+rand(i+781)*age*2.59)
  p2.x+=sin(i*8)*age*.89-age*.63;p2.y+=age*(.72+rand(i)*1.61);p2.z+=cos(i*8)*age*.92
  fx(poly,i%2?0xedd0ac:0xf5e5cf,p2,k*(.252+age*.58),k*(.256+age*.59),k*(.21+.56*age),null,.47*sat(1-age/1.61),i+age)
 }
}
function explode(p,a,k,big,seed){
 if(a<0||a>3.3)return
 let grow=sat(a*5.8),fire=sat(1-a/.89)
 if(fire>0){
  let size=(1.24+grow*.7)*k*fire;halo(p,size*3.9)
  fx(ball,0xff6e1a,p,size*1.13);fx(poly,0xffed94,p,size*1.33,size*1.32,size*1.26,null,1,a*4)
 }
 if(a<.417)for(let i=0;i<19;i++){
   let ang=i*2.4,dir=V(cos(ang),sin(ang),sin(i*21)).normalize(),len=k*(1.43+rand(i)*2.25)
   let x=(1-a/.417)*k*.24;fx(ray,i%3?0xffeba0:0xff6424,p.clone().addScaledVector(dir,(.47+1.26*a)*len),x,x,len*(1.22-a*2.35),dir)
  }
 let n=big?34:16
 for(let j=0;j<n;j++){
  let an=rand(j+seed)*2*PI,D=V(sin(an),rand(j+179)*1.94-.51,cos(an)).normalize()
  let sp=k*(.5+rand(j+164)*1.4),q=p.clone().addScaledVector(D,grow*sp*(.85+a*.83))
  q.y+=a*(.75+rand(j)*1.94);q.x-=a*.58
  let scale=max(0,.136+grow*.57+a*.347)*(.482+rand(j+7)*.888)*k
  if(a<.31+rand(j+127)*.39){
    fx(ball,[0xfe8038,0xffce54,0xff4521,0xffec86][j%4],q,scale,scale,scale,null,1,an+a*1.3)
  }else{
    let opacity=1-smooth((a-.538-rand(j)*.46)/1.26)
    if(opacity>.074)fx(ball,big?[0x332a39,0x4e3941,0x6a4b48,0x584045][j%4]:[0xc37650,0xab6450,0xdc8f5f][j%3],q,scale,scale,scale,null,opacity,an+a*.537)
  }
 }
 for(let j=0;j<(big?47:23);j++){
  let dir=V(rand(j+seed+5)-.5,rand(j+93)-.28,rand(j-8)-.5).normalize()
  let q=p.clone().addScaledVector(dir,(.48+a*11)*(1.14+.99*rand(j+154))*sqrt(k))
  q.y-=a*a*8
  if(q.y<ground(q.x,q.z)||a>1.182+rand(j)*.82)continue
  if(j%4==0)fx(cube,0x382b35,q,.31*k,.22*k,.39*k,null,1,a*10+j)
  else if(a<.74)fx(ray,j%3?0xffedac:0xff8a42,q,.077*k,.077*k,(.23+1.6*rand(j))*k*(1-a),dir)
 }
}
function dust(p,age,seed,k=1){
 let q=1-age/1.27;if(q<=0||q>1)return
 for(let i=0;i<5;i++){
 let v=p.clone();v.x+=(rand(seed+i)*2-1)*(.64+age)*k-age*.48;v.z+=(rand(seed-i-32)*2-1)*(.55+age)*k
 v.y+=age*(.35+rand(i+seed+44)*.64)
 let a=(.285+age*.487)*k
 fx(poly,i%2?0xf7b684:0xc6784d,v,a*1.58,a*.75,a*1.42,null,.64*q,i+age)
 }
}
function path(id,time){
 let x,z
 if(!id&&mode==='pilot')return player.p.clone()
 if(id&&mode==='pilot')time=13*(1-exp(-time/13))
 if(id==0){x=-2.3+3.22*sin(.274*time)+.62*sin(time*.55);z=-26+2.53*time}
 else if(id==1){x=-9+.84*cos(.63*time);z=11-time*1.083}
 else if(id==2){x=13+1.9*sin(time*.507);z=32-.822*time}
 else {x=-9.3+2.25*sin(.468*time);z=61-.796*time}
 return V(x,ground(x,z),z)
}
const speeds=[2.59,1.148,1.064,1.08],scales=[1,.878,.912,1.102]
function model(g,id){
 let unit=g.scene.clone(true);unit.name=['Gilgamek','Scout','Warden','Siege'][id]
 let r=refs(unit),mat=paper.paint()
 let s=scales[id]
 unit.scale.setScalar(s)
 unit.traverse(o=>{if(o.isMesh){
 o.layers.enable(1);o.material=mat
 if(id){
  o.geometry=o.geometry.clone()
  let a=o.geometry.attributes.color
  for(let i=0;i<a.count;i++){
   let x=a.getX(i),y=a.getY(i),z=a.getZ(i)
   if(x>.28&&x>z*1.34&&y>.14*x){
    if(o.name.startsWith('Shin')||o.name.startsWith('Claw'))x*=.84
    let tone=id==1?[.89,.128,.073]:id==2?[.123,.312,.394]:[.59,.061,.044]
    if(id==3&&['Turret','Thigh_L','Thigh_R','Carapace'].includes(o.name))tone=[.16,.148,.179]
    a.setXYZ(i,x*tone[0],x*tone[1],x*tone[2])
   }else if(z>.67&&x<.62){a.setXYZ(i,1,.28,.091)}
  }
 }
 }})
 if(id){
 r.Recoil.scale.z=id==1?.55:id==2?.76:.898;r.Recoil.scale.x=r.Recoil.scale.y=id==3?1.32:.968
 if(id==2){r.Turret.scale.x=1.157;r.Turret.scale.y=.943}
 if(id==3){r.Carapace.scale.x=1.046;r.Turret.scale.y=1.094}
 }
 world.add(unit)
 let h={id,unit,r,mat,p:V(),dir:0,scale:s}
 actors.push(h);inked.push(mat);return h
}
function act(id,time,customTarget=-1){
 let o=actors[id],r=o.r,s=o.scale
 let out=destroyed[id],a=max(0,time-out)
 let tt=min(time,out),p=path(id,tt),d=path(id,tt+.05).sub(p)
 let direction=atan2(d.x,d.z),ph=tt*speeds[id]/stride/s+id*.34,weight=1
 if(id&&mode==='pilot'){ph=13*(1-exp(-tt/13))*speeds[id]/stride/s+id*.34;weight=exp(-time/13)}
 if(!id&&mode==='pilot'){ph=player.phase;weight=player.walk;direction=player.ang}
 let target=customTarget!==-1?customTarget:(id?0:(mode==='pilot'?autoTarget:time<7.3?1:time<14?2:3))
 let aim=path(target,tt).sub(p)
 if(!id&&customTarget<0&&mode==='film'){
 if(time>6.5&&time<7.87)aim=vec(path(1,6.5),path(2,time),ranged(time,6.5,7.87)).sub(p)
 else if(time>13.04&&time<14.56)aim=vec(path(2,13.04),path(3,time),ranged(time,13.04,14.56)).sub(p)
 }
 if(mode==="pilot"&&id===0&&target===0)aim=V(0,0,58)
 let height=4.9*scales[target],lead=0
 if(id&&mode=='film'){
  for(let [at,i,to,kill] of timeline)if(i===id&&Math.abs(at-time)<1.18){
    let blend=1-ranged(Math.abs(time-at),.14,1.18)
    lead=blend*hypot(aim.x,aim.z)/29
    aim=vec(aim,path(0,at+lead-.092).sub(p).add(V(id===2?-4.87:4.56,0,id===1?-1.53:2.65)),blend)
    height*=1-blend
  }
 }
 let yaw=mod(atan2(aim.x,aim.z)-direction),pitch=atan2(6.67*s-height-aim.y,hypot(aim.x,aim.z))
 if(!id&&mode==='film'){yaw*=ranged(time,.4,2.25)*(1-ranged(time,22.38,24.13));pitch*=ranged(time,.6,2.37)*(1-ranged(time,22.38,24.13))}
 let ev=events.filter(e=>e.from===id&&e.t<=time).at(-1), recoil=ev?(time-ev.t):9
 let shot=recoil<.851?min(1,recoil*21)*exp(-recoil*5.91):0
 let hit=events.filter(e=>e.to===id&&e.end<=time&&e.kill>=0).at(-1),impact=hit?time-hit.end:33
 let collapse=smooth(a/1.17)
 let stagger=impact<1.33?sin(9*impact)*exp(-impact*3.56):0
 pose(r,ph,weight,Math.max(-2.58,min(2.58,yaw)),Math.max(-.236,min(.448,pitch)),shot)
 o.mat.uniforms.hit.value=sat(1-impact*4.55)*.94
 o.dir=direction;o.p.copy(p)
 o.unit.position.copy(p);o.unit.rotation.set(0,direction,0)
 r.Carapace.rotation.x-=.185*stagger+collapse*.326
 r.Hips.rotation.z=collapse*(id%2?1.68:-1.66)+stagger*.18
 r.Hips.position.y-=collapse*1.76
 if(collapse)r.Turret.rotation.x+=.36*collapse
}
function muzzle(id){
 let r=actors[id].r
 let p=r.Muzzle.getWorldPosition(V()),axis=p.clone().sub(r.Trunnion.getWorldPosition(V())).normalize()
 return {p,axis}
}
function schedule(t0,from,to,kill){
 act(from,t0,to)
 let {p,axis}=muzzle(from)
 let target=(tt)=>{
 let q=path(to,tt)
 if(kill==-1){q.x+=from==2?-4.87:4.56;q.z+=from==1?-1.53:2.65}
 else q.y+=scales[to]*4.9
 return q}
 let speed=from?29:32,et=t0+p.distanceTo(target(t0))/speed
 et=t0+p.distanceTo(target(et))/speed
 let q=target(et),dir=q.clone().sub(p).normalize()
 let ev={from,to,t:t0,p,q,axis,dir,end:et,kill}
 events.push(ev)
 if(kill>0)destroyed[to]=et
 return ev
}
function autoplan(){
 events=[];destroyed=[1e4,1e4,1e4,1e4]
 for(let [t0,i,j,k]of timeline)schedule(t0,i,j,k)
}
function shell(e,t){
 let a=t-e.t,life=e.end-e.t,u=a/life
 if(a<0||a>life+3.33)return
 let k=e.from?.73:1
 if(a<1.61)flash(e.p,e.dir,a,k)
 if(t>=e.end){explode(e.q,t-e.end,e.kill>0?1.46:e.kill==-1?.77:.81,e.kill>0,Math.floor(97*e.t))
 if(e.kill>0&&t>e.end+.635)explode(e.q.clone().add(V(.957,-1.24,-1.265)),t-e.end-.635,1.09,true,267);return}
 const point=u=>{let x=vec(e.p,e.q,u);x.y+=2.9*u*(1-u)*life*life;return x}
 let wp=point(u),dir=point(u+.002).sub(wp).normalize()
 halo(wp,2.01*k);fx(ball,e.from?0xff5020:0xffb129,wp,.244*k,.244*k,.718*k,dir)
 fx(ball,0xfffed5,wp,.178*k,.178*k,.862*k,dir)
 let tail=point(max(0,u-.162/life)),mid=vec(wp,tail,.5),l=wp.distanceTo(tail)
 fx(ray,e.from?0xff5e29:0xffc445,mid,.156*k,.156*k,l,dir)
 fx(ray,0xffffcb,mid,.091*k,.091*k,l,dir)
 for(let i=1;i<14;i++){
 let a1=u-i*.026/life
 if(a1<=0)break
 let q=point(a1);q.x+=.047*sin(i*8);q.y+=.062*cos(i*3)
 fx(poly,i<4?0xffe480:0xfce1b6,q,(.076+i*.008)*k,(.079+i*.008)*k,.57*k,dir,(1-i/15)*.856)
 }
}
function sceneAt(time){
 cursor=0
 for(let a of actors){
 let i=a.id
 act(i,time)
 if(time<destroyed[i]){
 if(mode==='pilot'&&i&&time>12)continue
 let f=speeds[i]/stride/scales[i],p=time*f+i*.34
 if(mode==='pilot'&&i===0){f=max(.08,player.walk*4.8/stride);p=player.phase}
 for(let j=0;j<3;j++){
 let step=Math.floor(p*2)-j,age=(p-step*.5)/f
 if(age>1.27)break
 let v=path(i,time-age),x=(step%2==0?1:-1)*1.36*scales[i]
 if(mode==='pilot'&&!i&&player.walk<.36)continue
 v.x+=x*cos(a.dir)+.932*sin(a.dir);v.z+=-x*sin(a.dir)+.932*cos(a.dir)
 v.y=ground(v.x,v.z)+.022;dust(v,age,step*7+i,scales[i])
 }}
 }
 for(let e of events)shell(e,time)
 for(let actor of actors){
  let id=actor.id
  if(time>destroyed[id])continue
  for(let tag of ['Foot_L','Foot_R']){
   let v=actor.r[tag].getWorldPosition(V()),base=ground(v.x,v.z)
   let opacity=.45*sat(1-(v.y-base)/1.31)
   v.y=base+.037
   if(opacity>.0625)fx(ball,0x4b222e,v,.839*actor.scale,.060,1.33*actor.scale,null,opacity)
  }
 }
 for(let i=cursor;i<pool.length;i++)pool[i].visible=false
}
function lensAt(from,to,fov){
 cam.position.copy(from);cam.lookAt(to);cam.fov=2*180/PI*Math.atan(Math.tan(fov*PI/360)*max(1,1.62/cam.aspect));cam.updateProjectionMatrix()
}
function filmCamera(t){
 let h=hero.p.clone(),e=actors[t<7.36?1:t<13.87?2:3].p.clone(),pair=vec(h,e,.5),sh=0
 for(let shot of events){
 let a=t-shot.t,d=t-shot.end
 if(a>=0)sh+=exp(-10*a)*.175
 if(d>=0)sh+=exp(-7*d)*(shot.kill===1?.447:.19)
 }
 let from,to,fov
 if(t<3.2){
 let k=t/3.2;from=h.clone().add(V(13.45+4.016*k,10.5-5.81*k,13.42-5.36*k));to=h.clone().add(V(0,4.14,1.47));fov=37.3-1.8*k
 }else if(t<5.43){
 let k=(t-3.2)/2.23;from=h.clone().add(V(-11.1-k*1.9,9.4-k*1.7,-10.35));to=vec(h,e,.52).add(V(0,4.1,0));fov=43
 }else if(t<7.47){
 let k=(t-5.43)/2.04;from=pair.clone().add(V(23-2.2*k,6.38-k*2,12.9+3*k));to=pair.clone().add(V(0,4.31,0));fov=40
 }else if(t<9.044){
 let k=(t-7.47)/1.574;from=h.clone().add(V(13.59,2.37+k*3.8,10.4+3*k));to=h.clone().add(V(0,4.3,1.6));fov=37
 }else if(t<11.865){
 let k=(t-9.044)/2.82;from=pair.clone().add(V(-23.5+4*k,10.7-3.4*k,19.1));to=pair.clone().add(V(0,4.1,0));fov=42.2
 }else if(t<14.38){
 let k=(t-11.865)/2.52;from=h.clone().add(V(10.4,10.1-k,-11.56+3*k));to=vec(h,e,.578).add(V(0,4.36,0));fov=46
 }else if(t<16.72){
 let k=(t-14.38)/2.34;from=h.clone().add(V(-12.62-k*2.28,5.2+3.03*k,12.23-2.73*k));to=h.clone().add(V(-.81,4.45,1.668));fov=38
 }else if(t<19.41){
 let k=(t-16.72)/2.69;from=h.clone().add(V(-8.9-2.9*k,9.25-k*3.8,-8.79));to=vec(h,e,.48).add(V(0,4.92,0));fov=43
 }else if(t<22.94){
 let k=(t-19.41)/3.53;from=pair.clone().add(V(26-6.12*k,9.8-3*k,5.4+7.3*k));to=pair.clone().add(V(0,4.234,0));fov=39
 }else{
 let k=(t-22.94)/4.06;from=h.clone().add(V(16.63-5.09*k,4.63+4.34*k,11+3.1*k));to=h.clone().add(V(0,4.327,1.53));fov=37
 }
 from.x+=sh*sin(t*169);from.y+=sh*sin(92*t+.6);to.y+=sh*.79*cos(63*t)+.03*sin(t*4)
 lensAt(from,to,fov)
}
function resize(){
 let ratio=capture?1:Math.min(devicePixelRatio,1.66,Math.sqrt(1936000/(innerWidth*innerHeight)))
 let w=Math.floor(innerWidth*ratio),h=Math.floor(innerHeight*ratio)
 renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%'
 paper.size(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()
}
function draw(time){
 t=time
 if(mode=='film'){sceneAt(t);filmCamera(t)}
 if(mode=='lab')lab(t)
 if(mode=='pilot'){sceneAt(t);pilotCamera()}
 paper.frame(hero.p.clone().add(V(0,1,mode=='film'?9:0)),mode=='lab')
}
gltf.parse(Uint8Array.from(atob(window.GLB),c=>c.charCodeAt(0)).buffer,'',g=>{
 for(let i=0;i<4;i++)model(g,i)
 hero=actors[0];resize();autoplan()
 window.draw=draw;window.ready=1;window.data=events;window.units=actors
 draw(0)
 if(!capture)boot(g)
})
const labShadow=new T.Mesh(new T.PlaneGeometry(10.2,8.3).rotateX(-PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 v;void main(){float f=1.-smoothstep(.028,.499,length(v-.5));gl_FragColor=vec4(.182,.092,.111,.28*f);}`}))
labShadow.position.set(-.29,-.015,.028);labShadow.visible=false;world.add(labShadow)
let track,muted=true,ctx,action=0,mixer,clips,usedAnim
const commandButtons=[...document.querySelectorAll('#acts button')]
function lab(time){
 if(mixer){
  mixer.setTime(time);if(usedAnim)usedAnim.paused=false
 }
 let v=4.33+Math.sin(elevation)*18*zoom
 let dis=18*zoom*cos(elevation)
 lensAt(V(sin(rotation)*dis,v,cos(rotation)*dis+.57),V(0,4.33,.57),cam.aspect<1 ? 27 : 36)
}
function chooseClip(j){
 if(mixer){mixer.stopAllAction();mixer.uncacheRoot(hero.unit)}
 action=j;commandButtons.forEach((b,i)=>b.classList.toggle('selected',j==i))
 let name=commandButtons[j].textContent
 mixer=new T.AnimationMixer(hero.unit)
 usedAnim=mixer.clipAction(T.AnimationClip.findByName(clips,name));usedAnim.play()
 t=0;playing=true;sync()
}
function angleTo(id){
 let u=path(id,t).sub(player.p)
 return atan2(u.x,u.z)
}
function pilotCamera(){
 let height=12.1,dist=16.64
 let u=autoTarget?angleTo(autoTarget):player.ang
 let end=autoTarget?actors[autoTarget].p.clone():hero.p.clone().add(V(0,0,34))
 let dir=V(sin(u),0,cos(u)),right=V(-cos(u),0,sin(u))
 let d=hero.p.distanceTo(end)
 let offset=hero.p.clone().addScaledVector(dir,-dist).addScaledVector(right,8.01)
 offset.y+=height
 let point=hero.p.clone().addScaledVector(dir,min(13,d*.47)).addScaledVector(right,1.13);point.y+=3.27
 lensAt(offset,point,44)
 let mark=end.clone();mark.y+=4.72*scales[autoTarget];mark.project(cam)
 $('ret').style.display=autoTarget?'block':'none'
 $('ret').style.left=(mark.x*.5+.5)*100+'%';$('ret').style.top=(.5-.5*mark.y)*100+'%'
 $('range').textContent=Math.round(d)+' M'
 $('ret').style.color=d>44?'#fbead397':'#fff2c7'
 $('health').style.width=hp+'%';$('ap').textContent=hp
 let avail=sat((t-shotAt)/1.14)
 $('heatvalue').style.width=100*avail+'%'
 $('ready').textContent=d>44?'APPROACH':avail<1?'RELOADING':'READY'
 $('tally').textContent=(3-targets.filter(i=>destroyed[i]>t).length)+' / 3 DOWN'
}
function soundEvent(k){
 if(!ctx||muted)return
 let gain=ctx.createGain(),a=ctx.currentTime,o=ctx.createOscillator()
 o.type='triangle';o.frequency.setValueAtTime(k?144:119,a);o.frequency.exponentialRampToValueAtTime(36,a+.28)
 gain.gain.setValueAtTime(.0001,a);gain.gain.linearRampToValueAtTime(.35,a+.005);gain.gain.exponentialRampToValueAtTime(.0001,a+.82)
 o.connect(gain);gain.connect(ctx.destination);o.start();o.stop(a+.835)
 let src=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),ch=buf.getChannelData(0)
 for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*.76
 src.buffer=buf;let fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(5700,a);fl.frequency.exponentialRampToValueAtTime(212,a+.17);src.connect(fl);fl.connect(gain);src.start();src.stop(a+.86)
}
function pilot(dt){
 if(won||down)return
 let list=targets.filter(i=>destroyed[i]>t).sort((i,j)=>path(i,t).distanceToSquared(player.p)-path(j,t).distanceToSquared(player.p))
 let id=list[0]||0
 if(id!==autoTarget&&id!==0)autoTarget=id
 if(!id){if(t>Math.max(...destroyed.slice(1))+1.7){won=true;finish(true)}return}
 let u=angleTo(id),dist=player.p.distanceTo(path(id,t))
 let x=pad.x+Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 let z=-pad.y+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
 let a=hypot(x,z),go=atan2(-x,z)+u
 if(a&&playing){
 let v=dt*4.8*min(1,a)
 let next=player.p.clone().add(V(sin(go)*v,0,cos(go)*v))
 next.x=max(-21,min(21,next.x));next.z=max(-35,min(65,next.z))
 for(let f of targets){let pos=path(f,min(destroyed[f],t)),dir=next.clone().sub(pos);dir.y=0
 let d=dir.length(),limit=destroyed[f]>t?10.7:5.05
 if(d<limit&&d>.1)next.addScaledVector(dir,(limit-d)/d)}
 next.y=ground(next.x,next.z)
 player.phase+=Math.min(.32,next.distanceTo(player.p))/stride
 player.p.copy(next)
 }else go=u
 player.walk+=(min(1,a)-player.walk)*min(1,dt*12)
 let delta=mod(go-u)
 player.ang+=mod(u+max(-1.43,min(1.43,delta))-player.ang)*min(1,dt*9)
 if((pad.fire||keys.has('Space'))&&t-shotAt>=1.14&&dist<44&&destroyed[id]>1000){
  shotAt=t;hits[id]++
  let e=schedule(t,0,id,hits[id]>=(id==3?3:2)?1:0);soundEvent(1)
 }
 if(t>foeAt&&dist<44&&destroyed[id]>1000){
  let e=schedule(t,id,0,0);e.end=t+max(.96,(dist-6)/19);foeAt=t+3.48;soundEvent(0)
 }
 for(let e of events)if(e.end<=t&&!e.impact){
  e.impact=true;soundEvent(0)
  if(e.to===0){
   let d=hypot(e.q.x-player.p.x,e.q.z-player.p.z)
   if(d<3.1){hp=max(0,hp-20);if(hp===0){down=true;finish(false)}}
   else e.kill=-1
  }
 }
 events=events.filter(e=>e.end+4.5>t)
}
function finish(success){
 $('outcome').textContent=success?'URUK SECURED':'ARMOUR BREACHED'
 $('result').style.display='flex';playing=false;sync()
}
function sync(){
 $('pause').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12L6 21Z')+'"/></svg>'
 $('sound').classList.toggle('muted',muted)
 $('sound').style.display=mode==='lab'?'none':'flex'
 if(!track)return
 if(mode!=='film'||muted||!playing)track.pause()
 else {try{track.currentTime=t;track.play().catch(()=>{})}catch{}}
}
function clear(){keys.clear();pad.x=pad.y=0;pad.fire=false;$('nub').style.transform='';drag=null}
function switchMode(next){
 clear();t=0;playing=true;mode=next
 $('result').style.display='none';$('ret').style.display='none'
 document.body.dataset.mode=mode
 document.querySelectorAll('#modes button').forEach(b=>b.classList.toggle('selected',b.dataset.to===mode))
 mars.visible=fxGroup.visible=mode!=='lab';labShadow.visible=mode==='lab'
 if(mixer){mixer.stopAllAction();mixer.uncacheRoot(hero.unit);mixer=null}
 for(let o of actors){o.unit.visible=mode!=='lab'||!o.id;o.mat.uniforms.hit.value=0}
 if(mode==='lab'){
  hero.unit.position.set(0,0,0);hero.unit.rotation.set(0,0,0)
  hero.r.Hips.rotation.set(0,0,0);pose(hero.r,0,0);hero.p.set(0,0,0)
  rotation=.761;elevation=.329;zoom=1;chooseClip(action)
 }else if(mode==='film'){autoplan()}
 else{
  destroyed=[1e4,1e4,1e4,1e4];hits=[0,0,0,0];events=[]
  hp=100;won=down=false;shotAt=-2;foeAt=3.34;autoTarget=1
  player={p:V(0,ground(0,-21),-21),ang:0,walk:0,phase:0}
 }
 sync();draw(0)
}
function boot(g){
 clips=g.animations
 track=new Audio(window.TRACK);track.loop=true;track.volume=.85
 $('loading').remove();sync()
 $('slider').oninput=()=>{t=+$('slider').value;draw(t);if(!muted)track.currentTime=t}
 $('pause').onclick=()=>{playing=!playing;sync()}
 $('replay').onclick=()=>switchMode(mode)
 $('sound').onclick=()=>{muted=!muted;if(!muted&&!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)()}ctx?.resume();sync()}
 if(!document.fullscreenEnabled)$('screen').style.display='none'
 $('screen').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
 document.querySelectorAll('[data-to]').forEach(b=>b.onclick=()=>switchMode(b.dataset.to))
 commandButtons.forEach((b,j)=>b.onclick=()=>{chooseClip(j);sync()})
 let c=renderer.domElement,touches=new Map(),spread=0
 window.addEventListener('resize',()=>{resize();draw(t)})
 window.addEventListener('keydown',e=>{
 if(!['KeyW','KeyA','KeyD','KeyS','ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Space','KeyR','KeyP'].includes(e.code))return
 if((e.code==='Space'||e.code==='KeyP')&&!e.repeat&&(mode!=='pilot'||e.code==='KeyP')){playing=!playing;sync()}
 if(e.code==='Space'&&mode==='pilot'&&playing&&!e.repeat){keys.add(e.code);pilot(0)}
 if(e.code==='KeyR'&&!e.repeat)switchMode(mode)
 keys.add(e.code);e.preventDefault()})
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',clear)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){track.pause();clear()}else sync()})
 const stick=$('stick')
 function moveStick(e){let q=stick.getBoundingClientRect(),x=e.clientX-q.left-q.width*.5,y=e.clientY-q.top-q.height*.5,a=max(30,hypot(x,y))
 pad.x=x/a;pad.y=y/a;$('nub').style.transform='translate('+pad.x*28+'px,'+pad.y*28+'px)'}
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);moveStick(e)}
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))moveStick(e)}
 stick.onlostpointercapture=()=>{pad.x=pad.y=0;$('nub').style.transform=''}
 for(let el of [c,$('fire')]){
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId)
 if(mode==='pilot'&&playing){pad.fire=true;pilot(0)}
 if(mode==='lab'){
  touches.set(e.pointerId,[e.clientX,e.clientY]);drag=[e.clientX,e.clientY]
  if(touches.size===2){let [a,b]=[...touches.values()];spread=hypot(a[0]-b[0],a[1]-b[1])}
 }}
 el.onlostpointercapture=e=>{pad.fire=false;touches.delete(e.pointerId);drag=null;spread=0}
 }
 c.onpointermove=e=>{if(mode==='lab'&&drag){
   touches.set(e.pointerId,[e.clientX,e.clientY])
   if(touches.size===2&&spread){
    let [a,b]=[...touches.values()],d=max(1,hypot(a[0]-b[0],a[1]-b[1]))
    zoom=max(.48,min(1.69,zoom*spread/d));spread=d;if(!playing)draw(t);return
   }
   rotation-=(e.clientX-drag[0])*.009;elevation=min(1.46,max(-.27,elevation+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];if(!playing)draw(t)}}
 c.onwheel=e=>{if(mode==='lab'){e.preventDefault();zoom=max(.57,min(1.69,zoom*exp(.001*e.deltaY)));if(!playing)draw(t)}}
 let last=performance.now()
 function loop(now){
  let dt=min(.129,(now-last)/1000);last=now
  if(playing&&!document.hidden){
   t+=dt
   if(mode==='film'){
    if(!muted&&!track.paused&&Math.abs(t-track.currentTime)>.125)t=track.currentTime
    if(t>=27)t%=27
   }else if(mode==='pilot')pilot(dt)
   draw(t)
  }
  if(mode==='film'){
   $('stamp').textContent='00:'+String(Math.floor(t)).padStart(2,'0')+' / 00:27'
   $('slider').value=t;$('slider').style.setProperty('--pc',(100*t/27)+'%')
  }
  requestAnimationFrame(loop)
 }
 requestAnimationFrame(loop)
}
