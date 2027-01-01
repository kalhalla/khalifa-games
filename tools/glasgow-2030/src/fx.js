// smoke, fire, tracer and snow. Everything is a function of time, so nothing is simulated each frame
import * as THREE from 'three';
const N=3600,NT=900;let i=0,it=0;
const A=new Float32Array(N*4),B=new Float32Array(N*4),C=new Float32Array(N*4),TA=new Float32Array(NT*4),TB=new Float32Array(NT*4),TC=new Float32Array(NT*3);
let aA,aB,aC,tA,tB,tC,uT={value:0},lo=N,hi=-1,tlo=NT,thi=-1;export const fogU={col:{value:new THREE.Color()},near:{value:1},far:{value:2}};
export let snowMat,snow;let now=0;
export function initFx(scene,nz){
 const q=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,-1,0,1,1,0,-1,1,0]);
 const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(q,3));g.instanceCount=N;
 aA=new THREE.InstancedBufferAttribute(A,4).setUsage(THREE.DynamicDrawUsage);aB=new THREE.InstancedBufferAttribute(B,4).setUsage(THREE.DynamicDrawUsage);aC=new THREE.InstancedBufferAttribute(C,4).setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('aA',aA);g.setAttribute('aB',aB);g.setAttribute('aC',aC);C.fill(0);for(let k=0;k<N;k++)A[k*4+3]=-1e4;
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:{t:uT,nz,fc:fogU.col,fn:fogU.near,ff:fogU.far},
  vertexShader:`attribute vec4 aA,aB,aC;uniform float t;varying vec2 q;varying vec4 v;varying float fz;
  void main(){float life=aB.w,a=(t-aA.w)/life;q=position.xy;v=vec4(a,aC.z,aC.w,aC.y);
   if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
   float e=1.-exp(-a*3.2);vec3 p=aA.xyz+aB.xyz*e*life*.31;float ty=aC.z;
   if(ty<2.5){p.xz+=vec2(1.7,.9)*a*life*(ty<.5?1.:.55);p.y+=(ty<.5?2.6:.7)*a*life;}
   if(ty>3.5&&ty<5.5){p.y-=(ty<4.5?9.:5.)*a*a*life*life*.5;}if(ty>5.5)p.xz+=vec2(.8,.4)*a*life;
   float s=aC.x*(ty<2.5||ty>4.5?mix(.35,1.,sqrt(a)):ty<3.5?mix(.6,1.,a):1.);
   vec4 mv=modelViewMatrix*vec4(p,1.);float r=aC.w+a*(ty<2.5?.7:0.);vec2 o=mat2(cos(r),-sin(r),sin(r),cos(r))*position.xy*s;mv.xy+=o;fz=-mv.z;gl_Position=projectionMatrix*mv;if(ty<3.5||ty>4.5){vec4 f=projectionMatrix*vec4(mv.xy,min(mv.z+s*1.15,-1.),1.);gl_Position.z=f.z/f.w*gl_Position.w;}}`,
  fragmentShader:`varying vec2 q;varying vec4 v;varying float fz;uniform sampler2D nz;uniform vec3 fc;uniform float fn,ff;
  void main(){float d=length(q);if(d>1.)discard;float a=v.x,ty=v.y;vec2 o=vec2(v.z*.37,v.z*.71);float k=clamp((texture2D(nz,q*.10+o+a*.03).r-.5)*1.25+.5,0.,1.)*.62+texture2D(nz,q*.27+o.yx-a*.05).r*.38;vec3 c;float li=clamp(.5+.55*dot(normalize(vec3(q+(k-.5)*1.5,sqrt(max(0.,1.-d*d))+.25)),vec3(-.42,.72,.55)),0.,1.);float al,ad=0.;
   if(ty<.5){al=smoothstep(1.,.25,d+k*.55-.2)*(1.-a)*smoothstep(0.,.06,a)*.82;c=mix(vec3(.05,.046,.045),vec3(.30,.30,.32),a*.7+k*.2)*mix(.55,1.5,li);}
   else if(ty<1.5){al=smoothstep(1.,.2,d+k*.5-.2)*pow(1.-a,1.5)*.78;c=mix(vec3(.42,.42,.44),vec3(.84,.87,.92),li);}
   else if(ty<2.5){al=smoothstep(1.,.1,d+k*.7-.25)*(1.-a);c=mix(vec3(1.5,.92,.35),vec3(.85,.22,.04),smoothstep(.0,.7,a+d*.4));c=mix(c,vec3(.1,.08,.07),smoothstep(.55,1.,a));ad=.75*(1.-a);}
   else if(ty>4.5&&ty<5.5){al=smoothstep(1.,.45,d+k*.75-.25)*pow(1.-a,.8)*.94;c=mix(vec3(.060,.046,.036),vec3(.36,.285,.215),li*.75+k*.2+a*.12);}
   else if(ty>5.5){al=smoothstep(1.,.4,d+k*.6-.22)*(1.-a*a)*smoothstep(0.,.05,a)*.92;c=mix(vec3(.50,.54,.62),vec3(1.0,1.0,1.02),li);}
   else if(ty<3.5){al=pow(1.-d,2.2)*(1.-a);c=vec3(1.7,1.25,.75);ad=1.;}
   else{al=smoothstep(.9,.5,d)*(1.-a*a);c=vec3(.09,.075,.065);}
   float f=smoothstep(fn,ff,fz);c=mix(c,fc,f*(1.-ad));al*=1.-f*.5*ad;
   gl_FragColor=vec4(pow(c,vec3(.4545))*al,al*(1.-ad));}`});
 const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=6;scene.add(o);
 const g2=new THREE.InstancedBufferGeometry();g2.setAttribute('position',new THREE.BufferAttribute(q,3));g2.instanceCount=NT;tA=new THREE.InstancedBufferAttribute(TA,4).setUsage(THREE.DynamicDrawUsage);tB=new THREE.InstancedBufferAttribute(TB,4).setUsage(THREE.DynamicDrawUsage);tC=new THREE.InstancedBufferAttribute(TC,3).setUsage(THREE.DynamicDrawUsage);for(let k=0;k<NT;k++)TA[k*4+3]=-1e4;
 g2.setAttribute('aA',tA);g2.setAttribute('aB',tB);g2.setAttribute('aC',tC);
 const m2=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:uT},vertexShader:`attribute vec4 aA,aB;attribute vec3 aC;uniform float t;varying vec3 c;varying float e;void main(){float a=(t-aA.w)/abs(aB.w);c=aC;e=position.y;if(a<0.||a>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 d=aB.xyz-aA.xyz;float L=length(d),s=min(1.,(aB.w<0.?60.:16.)/L);vec3 p0=aA.xyz+d*max(0.,a*(1.+s)-s),p1=aA.xyz+d*min(1.,a*(1.+s));
  vec4 m0=modelViewMatrix*vec4(p0,1.),m1=modelViewMatrix*vec4(p1,1.);vec4 m=mix(m0,m1,position.y*.5+.5);vec2 q=normalize((m1.xy/m1.z-m0.xy/m0.z)*-1.+1e-6);m.xy+=vec2(-q.y,q.x)*position.x*(.13-m.z*.00085);gl_Position=projectionMatrix*m;}`,fragmentShader:`varying vec3 c;varying float e;void main(){gl_FragColor=vec4(c*(.35+.65*(e*.5+.5)),1.);}`});
 const o2=new THREE.Mesh(g2,m2);o2.frustumCulled=false;o2.renderOrder=7;scene.add(o2);
 // falling snow in a box that moves with the camera
 const sn=700,p=new Float32Array(sn*3);for(let k=0;k<p.length;k++)p[k]=Math.random();const g3=new THREE.BufferGeometry();g3.setAttribute('position',new THREE.BufferAttribute(p,3));
 snowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:uT,c:{value:new THREE.Vector3()},s:{value:100},px:{value:1}},vertexShader:`uniform float t,s,px;uniform vec3 c;varying float a;void main(){vec3 p=position*s;p.y-=t*s*.055*(.7+position.x*.6);p.x+=t*s*.03+sin(t*.7+position.z*40.)*s*.012;p=mod(p-c,s)-s*.5+c;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(s*.9/-m.z*px*(.8+position.y),1.,7.*px);a=smoothstep(s*.62,s*.2,-m.z)*.75;}`,fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.95,.97,1.,a*(1.-d*1.6));}`});
 snow=new THREE.Points(g3,snowMat);snow.frustumCulled=false;snow.renderOrder=8;scene.add(snow);
}
// type 0 dark smoke 1 pale dust and snow 2 fire 3 flash 4 clods
export function puff(x,y,z,vx,vy,vz,life,size,type,delay=0){const k=i*4;A[k]=x;A[k+1]=y;A[k+2]=z;A[k+3]=now+delay;B[k]=vx;B[k+1]=vy;B[k+2]=vz;B[k+3]=life;C[k]=size;C[k+1]=0;C[k+2]=type;C[k+3]=Math.random()*6.28;lo=Math.min(lo,i);hi=Math.max(hi,i);i=(i+1)%N;}
export function tracer(ax,ay,az,bx,by,bz,life,r,g,b,long){const k=it*4;TA[k]=ax;TA[k+1]=ay;TA[k+2]=az;TA[k+3]=now;TB[k]=bx;TB[k+1]=by;TB[k+2]=bz;TB[k+3]=long?-life:life;TC[it*3]=r;TC[it*3+1]=g;TC[it*3+2]=b;tlo=Math.min(tlo,it);thi=Math.max(thi,it);it=(it+1)%NT;}
const R=(a=1)=>(Math.random()-.5)*2*a;
export function boom(x,y,z,r,big){ // r: blast size in metres
 const s=r,N=big?1:.5;puff(x,y+s*.15,z,0,0,0,.2,s*1.5,3);
 for(let k=0;k<9*N;k++)puff(x+R(s*.13),y+s*.1,z+R(s*.13),R(s*.6),s*(.35+Math.random()*.7),R(s*.6),.35+Math.random()*.4,s*(.24+Math.random()*.2),2);
 // the earth goes up in spikes, fast in the middle, and falls back
 for(let k=0;k<22*N;k++){const a=Math.random()*6.28,o=Math.random(),h=s*(1.3+2.6*(1-o)*Math.random());puff(x+Math.cos(a)*s*.1,y+.5,z+Math.sin(a)*s*.1,Math.cos(a)*s*o*1.1,h,Math.sin(a)*s*o*1.1,1.3+Math.random()*1.5,s*(.16+Math.random()*.24),5,Math.random()*.06);}
 for(let k=0;k<8*N;k++)puff(x+R(s*.4),y+.8,z+R(s*.4),R(s*1.3),s*.25,R(s*1.3),2.4+Math.random()*2,s*(.35+Math.random()*.3),k%2?5:1,.08);
 for(let k=0;k<22*N;k++)puff(x,y+1,z,R(s*1.7),s*(1.2+Math.random()*2.4),R(s*1.7),1.2+Math.random()*.9,.22+s*.016*Math.random(),4);
 if(big)for(let k=0;k<6;k++)puff(x+R(s*.3),y+s*.3,z+R(s*.3),R(s*.3),s*(.6+Math.random()),R(s*.3),6+Math.random()*5,s*(.5+Math.random()*.45),0,.3+k*.1);
}
export function column(x,y,z,s,fire){puff(x+R(s*.3),y,z+R(s*.3),R(.6),3.2+Math.random()*1.5,R(.6),6+Math.random()*4,s*(1+Math.random()*.7),0);if(fire)puff(x+R(s*.35),y+s*.1,z+R(s*.35),0,2.2,0,.6+Math.random()*.4,s*(.32+Math.random()*.22),2);}
export function tickFx(t){now=t;uT.value=t;const up=(a,l,h)=>{a.clearUpdateRanges();a.addUpdateRange(l*a.itemSize,(h-l+1)*a.itemSize);a.needsUpdate=true;};
 if(hi>=0){for(const a of [aA,aB,aC])up(a,lo,hi);lo=N;hi=-1;}if(thi>=0){for(const a of [tA,tB,tC])up(a,tlo,thi);tlo=NT;thi=-1;}}
export function resetFx(){for(let k=0;k<N;k++)A[k*4+3]=-1e4;for(let k=0;k<NT;k++)TA[k*4+3]=-1e4;lo=0;hi=N-1;tlo=0;thi=NT-1;}
