// Small shared tools: colours, a box-by-box builder that remembers its pieces, and materials whose vertices move in the shader.
import * as T from 'three'
export const SUN=new T.Vector3(.15,.47,.87).normalize()
const cc=new T.Color(),lut=new Map()
export const lin=h=>{let v=lut.get(h);if(!v){cc.set(h);v=[cc.r,cc.g,cc.b];lut.set(h,v)}return v}
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,u)=>a+(b-a)*u,ease=u=>{u=clamp(u);return u*u*(3-2*u)}
export const hyp=(x,z)=>Math.hypot(x,z),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angTo=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d}
let seed=20261230;export const reseed=n=>{seed=n};export const rnd=(a=1,b)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;const u=seed/4294967296;return b===undefined?u*a:a+(b-a)*u}
export const pick=a=>a[Math.floor(rnd()*a.length)]
// one instance of a paint: vertex colours, soft daylight, vertices moved by GLSL that may change pos, nor, lin and mm
export function paintWith({head='',body='',uniforms={},key='',params={}}){
 const inject=(s,depth)=>{Object.assign(s.uniforms,uniforms);s.vertexShader=head+'\n'+s.vertexShader
  const pre=`vec3 pos=position,nor=vec3(0.,1.,0.),lin=vec3(1.);mat4 mm=mat4(1.);${depth?'':'nor=normal;'}\n#ifdef USE_COLOR\nlin=color;\n#endif\n${body}\n`
  if(depth)s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',pre+'vec3 transformed=pos;')
  else s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',pre+'vec3 objectNormal=nor;\n#ifdef USE_COLOR\nvColor.xyz=lin;\n#endif\n').replace('#include <begin_vertex>','vec3 transformed=pos;')}
 const m=new T.MeshLambertMaterial({vertexColors:true,...params});m.onBeforeCompile=s=>inject(s,false);m.customProgramCacheKey=()=>'pw'+key+body.length+head.length
 const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>inject(s,true);d.customProgramCacheKey=()=>'pd'+key+body.length+head.length
 m.userData.depth=d;return m}
export const paper={sun:SUN,env:{haze:{value:new T.Vector2(70,.0045)}},paintWith,hook:m=>{m.castShadow=true;m.receiveShadow=true;m.customDepthMaterial=m.material.userData.depth;return m}}
// --- Build: solids added one at a time. Every piece can later be shot off, or thrown when the whole thing falls
const M=new T.Matrix4(),E=new T.Euler(),Q=new T.Quaternion(),S1=new T.Vector3(1,1,1),V=new T.Vector3(),N3=new T.Matrix3()
export class Build{
 constructor(){this.p=[];this.n=[];this.c=[];this.k=[];this.bits=[]}
 add(g,x,y,z,color,o={}){
  const G=g.index?g.toNonIndexed():g,P=G.attributes.position,N=G.attributes.normal,first=this.p.length/3,k=1+(o.vary??.05)*(rnd()-.5)*2,glow=o.glow||1
  M.compose(V.set(x,y,z),Q.setFromEuler(E.set(o.rx||0,o.ry||0,o.rz||0,'YXZ')),S1);N3.getNormalMatrix(M);const c=lin(color),kd=o.k??(o.glass?1:o.glow>1.1?2:0);for(let i=0;i<P.count;i++)this.k.push(kd)
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  for(let i=0;i<P.count;i++){V.fromBufferAttribute(P,i).applyMatrix4(M);this.p.push(V.x,V.y,V.z);lo[0]=Math.min(lo[0],V.x);hi[0]=Math.max(hi[0],V.x);lo[1]=Math.min(lo[1],V.y);hi[1]=Math.max(hi[1],V.y);lo[2]=Math.min(lo[2],V.z);hi[2]=Math.max(hi[2],V.z)
   V.fromBufferAttribute(N,i).applyMatrix3(N3).normalize();this.n.push(V.x,V.y,V.z);this.c.push(c[0]*k*glow,c[1]*k*glow,c[2]*k*glow)}
  this.bits.push({f:first,c:P.count,x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2,s:Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),color,core:!!o.core,small:!!o.small,glass:!!o.glass,hp:o.hp??(o.glass?12:60)});return this}
 // raw triangles with their own normals, for leaves
 tri(a,b,c,n,color,k=3,vary=1){const q=lin(color),first=this.p.length/3;for(const v of [a,b,c]){this.p.push(...v);this.n.push(...n);this.c.push(q[0]*vary,q[1]*vary,q[2]*vary);this.k.push(k)}return first}
 mark(first,color,o={}){let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=first*3;i<this.p.length;i++){lo[i%3]=Math.min(lo[i%3],this.p[i]);hi[i%3]=Math.max(hi[i%3],this.p[i])}this.bits.push({f:first,c:this.p.length/3-first,x:(lo[0]+hi[0])/2,y:(lo[1]+hi[1])/2,z:(lo[2]+hi[2])/2,s:Math.max(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2]),color,small:true,hp:20,...o});return this}
 // boxes stand on y
 box(x,y,z,w,h,d,color,o){return this.add(new T.BoxGeometry(w,h,d),x,y+h/2,z,color,o)}
 cyl(x,y,z,r0,r1,h,color,o={}){return this.add(new T.CylinderGeometry(r1,r0,h,o.seg||14,1,!!o.open),x,y+h/2,z,color,o)}
 ball(x,y,z,r,color,o={}){return this.add(new T.SphereGeometry(r,o.seg||12,o.rings||8),x,y,z,color,o)}
 // a flat outline given a thickness: pts in x and y, extruded along z
 plate(pts,t,x,y,z,color,o){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));const g=new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:6});g.translate(0,0,-t/2);return this.add(g,x,y,z,color,o)}
 star(x,y,z,r,color,o={}){const n=o.points||8,p=[];for(let i=0;i<n*2;i++){const a=i/n*Math.PI,q=i%2?r*.28:r*(i%4?.68:1);p.push([Math.sin(a)*q,Math.cos(a)*q])}return this.plate(p,o.t||.16,x,y,z,color,o)}
 geo(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('aK',new T.Float32BufferAttribute(this.k,1))
  g.userData.pieces=this.bits.map(b=>[b.f,b.c,b.small?1:0]);g.userData.bits=this.bits;g.computeBoundingSphere();g.computeBoundingBox();return g}
}
// --- Marks: rings, discs, lines and splats on the ground, rewritten each frame. One draw
export class Marks{
 constructor(scene,cap=460){this.cap=cap;this.n=0;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));g.setIndex([0,2,1,0,3,2])
  this.a=new Float32Array(cap*12);this.b=new T.InstancedInterleavedBuffer(this.a,12);this.b.setUsage(T.DynamicDrawUsage);['iA','iB','iC'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(this.b,4,i*4)));this.g=g
  this.time={value:0}
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:this.time},vertexShader:`attribute vec4 iA,iB,iC;varying vec2 q;varying vec4 k,col;void main(){q=position.xz;k=iB;col=iC;float c=cos(iA.w),s=sin(iA.w);vec2 p=q*iB.xy;
   vec4 v=viewMatrix*vec4(iA.xyz+vec3(p.x*c+p.y*s,0.,-p.x*s+p.y*c),1.);v.xyz*=1.-.35/max(1.,-v.z);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`uniform float time;varying vec2 q;varying vec4 k,col;void main(){float r=length(q),a=col.a,px=fwidth(r);
   if(k.z<.5){float w=k.w/k.x;a*=smoothstep(1.,1.-px*1.5,r)*smoothstep(1.-w-px*1.5,1.-w,r)+.10*step(k.x,3.)*step(r,1.-w);}
   else if(k.z<1.5)a*=smoothstep(1.,.2,r);
   else if(k.z<2.5){a*=smoothstep(1.,.5,abs(q.x));a*=.55+.45*step(.4,fract(q.y*k.y*.7-time*3.));}
   else if(k.z<3.5){float w=k.w/k.x,an=atan(q.y,q.x);a*=smoothstep(1.,1.-px*1.5,r)*smoothstep(1.-w-px*1.5,1.-w,r)*step(.35,fract(an*2.5465+time*.4))+.07*step(k.x,3.)*step(r,1.-w);}
   else if(k.z<4.5){float w=.22,an=fract(atan(q.x,q.y)/6.2832+.5);a*=smoothstep(1.,1.-px*1.5,r)*smoothstep(1.-w-px*1.5,1.-w,r)*(an<k.w?1.:.18);}
   else if(k.z>6.5){vec2 d=max(abs(q)-vec2(.42,.62),0.)/vec2(.58,.38);a*=smoothstep(1.,.0,length(d));}
   else if(k.z>5.5){float an=abs(atan(q.x,q.y));if(r>1.||an>k.w)discard;a*=(.35+.65*(1.-r))+.5*step(k.w-an,px*2./max(r,.05))+.4*step(1.-px*2.,r);}
   else{vec2 d=abs(q);float m=d.x+d.y;a*=step(m,1.)*(m<.62?1.:.0)+step(.62,m)*step(m,1.)*.35;}
   if(a<.01)discard;gl_FragColor=vec4(col.rgb,a);}`}));m.frustumCulled=false;m.renderOrder=3;scene.add(m)}
 begin(t){this.n=0;this.time.value=t}
 put(x,y,z,rot,hw,hl,type,param,r,g,b,a){if(this.n>=this.cap)return;const i=this.n++*12,A=this.a;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=rot;A[i+4]=hw;A[i+5]=hl;A[i+6]=type;A[i+7]=param;A[i+8]=r;A[i+9]=g;A[i+10]=b;A[i+11]=a}
 ring(x,z,R,w,c,a=1,y=.06,dash=false){this.put(x,y,z,0,R,R,dash?3:0,w,c[0],c[1],c[2],a)}
 disc(x,z,R,c,a=1,y=.05){this.put(x,y,z,0,R,R,1,0,c[0],c[1],c[2],a)}
 arc(x,z,R,u,c,a=1,y=.07){this.put(x,y,z,0,R,R,4,u,c[0],c[1],c[2],a)}
 gem(x,z,R,c,a=1,y=.07){this.put(x,y,z,0,R,R,5,0,c[0],c[1],c[2],a)}
 line(x0,z0,x1,z1,w,c,a=1,y=.08){const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz)||1;this.put((x0+x1)/2,y,(z0+z1)/2,Math.atan2(dx,dz),w,l/2,2,0,c[0],c[1],c[2],a)}
 end(){this.g.instanceCount=this.n;this.b.clearUpdateRanges?.();this.b.needsUpdate=true}
}
// --- Ghosts: flat shapes that face the camera: the red after-image of a running man, a glow, an arrow over a head. One draw
export class Ghosts{
 constructor(scene,cap=160){this.cap=cap;this.n=0;this.live=[];const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3])
  this.a=new Float32Array(cap*12);this.b=new T.InstancedInterleavedBuffer(this.a,12);this.b.setUsage(T.DynamicDrawUsage);['iA','iB','iC'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(this.b,4,i*4)));this.g=g
  const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.NormalBlending,vertexShader:`attribute vec4 iA,iB,iC;varying vec2 q;varying vec4 col;varying float k;void main(){q=position.xy;col=iC;k=iB.z;
   vec4 v=viewMatrix*vec4(iA.xyz,1.);v.xy+=q*iB.xy;v.xyz*=1.-iB.w/max(1.,-v.z);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec2 q;varying vec4 col;varying float k;void main(){float a=col.a;
   if(k<.5){float y=q.y,x=abs(q.x);float w=y>.92?0.:y>.66?.30:y>.60?.52:y>.38?.24:y>-.12?.62-.2*(.38-y):.50-.16*(-.12-y);a*=smoothstep(w,w-.12,x)*step(y,.92);}
   else if(k<1.5){float r=length(q);a*=pow(max(0.,1.-r),2.);}
   else if(k<2.5){vec2 p=q*vec2(1.,1.);float e=max(abs(p.x)*.92-(p.y+.62)*.62,p.y-.62);float w=fwidth(e);float inn=1.-smoothstep(-w,w,e+.10),o=1.-smoothstep(-w,w,e-.06);if(o<.01)discard;gl_FragColor=vec4(mix(vec3(.09,.06,.12),col.rgb,inn),o*col.a);return;}
   else{vec2 d=abs(q);float e=max(d.x,d.y);a*=step(.86,e)*step(.55,min(d.x,d.y));}
   if(a<.01)discard;gl_FragColor=vec4(col.rgb,a);}`}));m.frustumCulled=false;m.renderOrder=9;scene.add(m)}
 begin(){this.n=0}
 put(x,y,z,hw,hh,type,fwd,c,a){if(this.n>=this.cap)return;const i=this.n++*12,A=this.a;A[i]=x;A[i+1]=y;A[i+2]=z;A[i+3]=0;A[i+4]=hw;A[i+5]=hh;A[i+6]=type;A[i+7]=fwd;A[i+8]=c[0];A[i+9]=c[1];A[i+10]=c[2];A[i+11]=a}
 end(){this.g.instanceCount=this.n;this.b.needsUpdate=true}
}
// --- Blood: splats that stay. Grows as it pools
export class Blood{
 constructor(scene,cap=220){this.cap=cap;this.i=0;this.on=true;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,-1,1,0,-1,1,0,1,-1,0,1],3));g.setIndex([0,2,1,0,3,2]);this.a=new Float32Array(cap*8).fill(-999);this.b=new T.InstancedInterleavedBuffer(this.a,8);['iA','iB'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(this.b,4,i*4)));g.instanceCount=0;this.g=g;this.time={value:0}
  this.mesh=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:this.time},vertexShader:`attribute vec4 iA,iB;uniform float time;varying vec2 q;varying float s;void main(){q=position.xz*1.3;s=iB.y;float u=clamp((time-iB.x)/iB.z,0.,1.);u=1.-(1.-u)*(1.-u);float c=cos(iA.w),n=sin(iA.w);vec2 p=position.xz*iA.z*(.25+.75*u);p.y*=iB.w;
   vec4 v=viewMatrix*vec4(iA.x+p.x*c+p.y*n,.045,iA.y-p.x*n+p.y*c,1.);v.xyz*=1.-.2/max(1.,-v.z);gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec2 q;varying float s;void main(){float r=length(q),a=atan(q.y,q.x);float e=.56+.07*sin(a*2.+s)+.05*sin(a*3.+s*2.3)+.03*sin(a*7.+s*4.1);float f=fwidth(r)*1.2+.004;float d=smoothstep(e+f,e-f,r);for(int i=0;i<4;i++){float t=s*2.+(float(i)-1.5)*.42+.3*sin(s*float(i+3));float R=.085-.016*float(i);vec2 c=vec2(cos(t),sin(t))*(.72+.20*float(i)*fract(s*.37)+.12*float(i));vec2 o=q-c;o-=c*clamp(dot(o,c)/dot(c,c),-.18,0.);d=max(d,smoothstep(R+f,R-f,length(o)));}if(d<.02)discard;float g=smoothstep(.10,.0,abs(length(q-vec2(-.10,.16))-e*.42))*step(q.y,.3)*step(q.x,.05);gl_FragColor=vec4(mix(vec3(.36,.012,.045),vec3(.47,.02,.06),smoothstep(e,0.,r))+g*vec3(.20,.10,.10),d*.93);}`}));this.mesh.frustumCulled=false;this.mesh.renderOrder=1;scene.add(this.mesh)}
 add(t,x,z,r,grow=1.6,rot=rnd(6.28),long=1){if(!this.on)return;const i=(this.i++%this.cap)*8,A=this.a;A[i]=x;A[i+1]=z;A[i+2]=r;A[i+3]=rot;A[i+4]=t;A[i+5]=rnd(20);A[i+6]=grow;A[i+7]=long;this.g.instanceCount=Math.min(this.i,this.cap);this.b.needsUpdate=true}
 clear(){this.i=0;this.g.instanceCount=0}
}
