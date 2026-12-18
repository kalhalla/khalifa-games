// Stateless, age-driven effects lifted from the Gate of Uruk prototype: every frame redraws
// each effect from its age, using one pool of meshes. k scales an effect to the Mek size.
import * as T from 'three'
const {sin,cos,min,max,sqrt,PI}=Math
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),sat=x=>min(1,max(x,0)),smooth=x=>sat(x)**2*(3-2*sat(x))
const rand=n=>{let v=sin(n*75.391+2.4)*37491.13;return v-Math.floor(v)}
export function createFx(world,ground){
 const poly=new T.IcosahedronGeometry(1,0),cube=new T.BoxGeometry(),ray=new T.CylinderGeometry(.15,1,1,6,1,false).rotateX(PI/2),ball=new T.IcosahedronGeometry(1,1)
 const quad=new T.PlaneGeometry(2,2),ring=new T.RingGeometry(.86,1,40).rotateX(-PI/2),disc=new T.CircleGeometry(1,32).rotateX(-PI/2)
 const pool=[],group=new T.Group();group.name='Ejecta';world.add(group)
 let cursor=0;const memo=new Map(),Z=V(0,0,1)
 const glow=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(1,.43,.12)}},
  vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 q;uniform vec3 tint;void main(){float s=max(1.-length(q),0.);gl_FragColor=vec4(tint,.61*s*s*s);}`})
 const glowCool=glow.clone();glowCool.uniforms.tint.value=new T.Color(.1,.75,.8)
 function fx(g,color,point,x,y=x,z=x,direction=null,opacity=1,spin=0){
  let o=pool[cursor++]
  if(!o){o=new T.Mesh(g);group.add(o);pool.push(o)}
  const q=Math.floor(opacity*16),key=color+q/32
  let m=memo.get(key)
  if(!m){m=new T.MeshBasicMaterial({color:new T.Color().setHex(color,T.LinearSRGBColorSpace),transparent:opacity<.999,opacity:q/16,depthWrite:opacity>=.999})
   if(color<0xf60000&&color!==0x4b222e){
    m.onBeforeCompile=sh=>{
     sh.vertexShader='varying float grade;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     grade=dot(normalize(mat3(modelMatrix)*normal),vec3(.61,.71,.38));`)
     sh.fragmentShader='varying float grade;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     diffuseColor.rgb*=.806+.19*step(-.05,grade)+.165*step(.43,grade);
     diffuseColor.rgb+=vec3(.117,.072,.05)*smoothstep(.65,.876,grade);`)
    }}
   memo.set(key,m)}
  o.visible=true;o.material=m;o.geometry=g;o.position.copy(point);o.scale.set(x,y,z)
  if(direction)o.quaternion.setFromUnitVectors(Z,direction);else o.rotation.set(spin*.64,spin,spin*.16)
  return o
 }
 function halo(p,r,cool=false){fx(quad,0xffdd66,p,r).material=cool?glowCool:glow}
 function flash(p,dir,age,k=1){
  const f=sat(1-age/.186),q=(1-f)*2.3*k
  if(f>0){
   const h=p.clone().addScaledVector(dir,q+.32*k);halo(h,k*(2.9+f*3.8))
   fx(ray,0xff7428,h.clone().addScaledVector(dir,.12*k),k*f*1.45,k*f*1.45,3.96*f*k,dir)
   fx(poly,0xfff6c2,h,k*f*1.05,k*f*1.06,2.445*f*k,dir)
   for(let j=0;j<9;j++){
    const a=j*6.283/9,d=V(cos(a),sin(a),cos(a*4.5)).addScaledVector(dir,1.73).normalize(),w=f*.268*k
    fx(ray,j%2?0xffe481:0xfffbdb,h.clone().addScaledVector(d,(1.12+rand(j))*k*f),w,w,(1+rand(j)*2.73)*k*f,d)
   }}
  if(age<1.3)for(let i=0;i<6;i++){
   const p2=p.clone().addScaledVector(dir,(.6+rand(i+781)*age*2.59)*k)
   p2.x+=(sin(i*8)*age*.89-age*.63)*k;p2.y+=age*(.72+rand(i)*1.61)*k;p2.z+=cos(i*8)*age*.92*k
   fx(poly,i%2?0xedd0ac:0xf5e5cf,p2,k*(.252+age*.58),k*(.256+age*.59),k*(.21+.56*age),null,.47*sat(1-age/1.3),i+age)
  }
 }
 function explode(p,a,k,big,seed){
  if(a<0||a>3.3)return
  const grow=sat(a*5.8),fire=sat(1-a/.89)
  if(fire>0){
   const size=(1.24+grow*.7)*k*fire;halo(p,size*3.9)
   fx(ball,0xff6e1a,p,size*1.13);fx(poly,0xffed94,p,size*1.33,size*1.32,size*1.26,null,1,a*4)
  }
  if(a<.417)for(let i=0;i<(big?19:11);i++){
   const ang=i*2.4,dir=V(cos(ang),sin(ang),sin(i*21)).normalize(),len=k*(1.43+rand(i)*2.25)
   const x=(1-a/.417)*k*.24;fx(ray,i%3?0xffeba0:0xff6424,p.clone().addScaledVector(dir,(.47+1.26*a)*len),x,x,len*(1.22-a*2.35),dir)
  }
  const n=big?30:10
  for(let j=0;j<n;j++){
   const an=rand(j+seed)*2*PI,D=V(sin(an),rand(j+179)*1.94-.51,cos(an)).normalize()
   const sp=k*(.5+rand(j+164)*1.4),q=p.clone().addScaledVector(D,grow*sp*(.85+a*.83))
   q.y+=a*(.75+rand(j)*1.94)*k;q.x-=a*.58*k
   const scale=max(0,.136+grow*.57+a*.347)*(.482+rand(j+7)*.888)*k
   if(a<.31+rand(j+127)*.39)fx(ball,[0xfe8038,0xffce54,0xff4521,0xffec86][j%4],q,scale,scale,scale,null,1,an+a*1.3)
   else{
    const opacity=1-smooth((a-.538-rand(j)*.46)/1.26)
    if(opacity>.074)fx(ball,big?[0x332a39,0x4e3941,0x6a4b48,0x584045][j%4]:[0xc37650,0xab6450,0xdc8f5f][j%3],q,scale,scale,scale,null,opacity,an+a*.537)
   }
  }
  for(let j=0;j<(big?36:12);j++){
   const dir=V(rand(j+seed+5)-.5,rand(j+93)-.28,rand(j-8)-.5).normalize()
   const q=p.clone().addScaledVector(dir,(.48+a*11)*(1.14+.99*rand(j+154))*sqrt(k)*.7)
   q.y-=a*a*8
   if(q.y<ground(q.x,q.z)||a>1.182+rand(j)*.82)continue
   if(j%4==0)fx(cube,0x382b35,q,.31*k,.22*k,.39*k,null,1,a*10+j)
   else if(a<.74)fx(ray,j%3?0xffedac:0xff8a42,q,.077*k,.077*k,(.23+1.6*rand(j))*k*(1-a),dir)
  }
 }
 function dust(p,age,seed,k=1,life=1.27){
  const q=1-age/life;if(q<=0||q>1)return
  for(let i=0;i<4;i++){
   const v=p.clone();v.x+=((rand(seed+i)*2-1)*(.64+age)-age*.48)*k;v.z+=(rand(seed-i-32)*2-1)*(.55+age)*k
   v.y+=age*(.35+rand(i+seed+44)*.64)*k
   const a=(.285+age*.487)*k
   fx(poly,i%2?0xf7b684:0xc6784d,v,a*1.58,a*.75,a*1.42,null,.64*q,i+age)
  }
 }
 function debris(p,a,k,seed,colors=[0x8a5a4c,0xd9c7a2,0x463b49]){
  if(a>1.4)return
  for(let j=0;j<16;j++){
   const dir=V(rand(j+seed)-.5,.25+rand(j+31)*.7,rand(j+77)-.5).normalize(),q=p.clone().addScaledVector(dir,a*(5+7*rand(j+3))*k)
   q.y-=a*a*9;if(q.y<ground(q.x,q.z))continue
   const s=(.18+.3*rand(j+9))*k;fx(cube,colors[j%colors.length],q,s,s*.7,s*1.2,null,1,a*9+j)
  }
 }
 function shell(p,dir,k=1,hot=false){
  halo(p,2.01*k);fx(ball,hot?0xff5020:0xffb129,p,.244*k,.244*k,.718*k,dir);fx(ball,0xfffed5,p,.178*k,.178*k,.862*k,dir)
  const mid=p.clone().addScaledVector(dir,-1.6*k)
  fx(ray,hot?0xff5e29:0xffc445,mid,.156*k,.156*k,3.2*k,dir);fx(ray,0xffffcb,mid,.091*k,.091*k,3.2*k,dir)
 }
 function blob(p,sx,sz,opacity){if(opacity>.0625)fx(ball,0x4b222e,p,sx,.06,sz,null,opacity)}
 return {fx,halo,flash,explode,dust,debris,shell,blob,ring,disc,cube,ball,poly,ray,
  begin(){cursor=0},end(){for(let i=cursor;i<pool.length;i++)pool[i].visible=false},group}
}
