// Lifted from Mars Wars (gilgamek/src/src/duel/boom.mjs) and re-tuned: earth gravity, concrete dust, Three's own shadow pass.
// Everything that burns, smokes, bursts or breaks on the battlefield.
//
// The GPU does the moving: an effect is a handful of instances, each a pure function of its start time and seed, so the script only
// writes numbers when something happens and a replay looks the same. Time is the battle clock t in seconds; stepping, pausing and
// running at 4x all come free. World space: y up. Gravity in the game is 5 m/s2 (low, so things hang).
//
// Four pools share one layout of 16 numbers an instance:  A = place, start time   B = travel or speed, life   C, D = per pool
//   lobes   domes that face the camera with a cauliflower skin: fire that cools into smoke, dust, earth. Solid, so no see-through layers
//   chips   lit lumps that fly, bounce once and lie flat: armour, masonry, clods, kit
//   streaks flat bright shapes: sparks, flashes, embers
//   flats   drawn on the ground: soft shadows, light from a blast, the shock ring
// Each has a lasting part (written once, dropped when its life is over) and a part rewritten every frame (wrecks, shadows).
import * as T from 'three'
const {sin,cos,min,max,abs,exp,sqrt,PI,floor,hypot}=Math
const GRAV=9,STRIDE=16,sat=x=>min(1,max(0,x)),hash=v=>{const q=sin(v*127.1+311.7)*43758.5453;return q-floor(q)},mix=(a,b,u)=>a+(b-a)*u
// colours, as they appear on the screen
const SOOT=0x3a303c,SOOT2=0x4b3f48,SOOT3=0x66565a,TAN=0xb39f9c,TAN2=0xc2aea6,EARTH=0xa8918c,EARTH2=0x857078,CREAM=0xc4b4ae,GREY=0x8f8078
const wind='const vec3 wind=vec3(.95,0.,-.42);'
const WX=.95,WZ=-.42

// a pool of instances: [0,n) lasting, [n,m) this frame only
class Pool{
 constructor(cap){this.cap=cap;this.a=new Float32Array(cap*STRIDE);this.end=new Float64Array(cap);this.n=this.m=0;this.lo=1e9;this.hi=-1
  this.buf=new T.InstancedInterleavedBuffer(this.a,STRIDE,1);this.buf.setUsage(T.DynamicDrawUsage);this.over=0}
 bind(g){['iA','iB','iC','iD'].forEach((k,i)=>g.setAttribute(k,new T.InterleavedBufferAttribute(this.buf,4,i*4)));return g}
 set(i,a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3){const a=this.a;i*=STRIDE
  a[i]=a0;a[i+1]=a1;a[i+2]=a2;a[i+3]=a3;a[i+4]=b0;a[i+5]=b1;a[i+6]=b2;a[i+7]=b3;a[i+8]=c0;a[i+9]=c1;a[i+10]=c2;a[i+11]=c3;a[i+12]=d0;a[i+13]=d1;a[i+14]=d2;a[i+15]=d3}
 touch(i){if(i<this.lo)this.lo=i;if(i>this.hi)this.hi=i}
 // lasting: start time at a3, life b3
 add(a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3){
  if(this.n>=this.cap)this.sweep(a3);let i=this.n;if(i>=this.cap)i=this.over++%this.cap;else this.n++
  this.end[i]=a3+b3;this.set(i,a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3);this.touch(i)}
 // for this frame only. Call after every add of the frame
 now(a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3){if(this.m<this.cap)this.set(this.m++,a0,a1,a2,a3,b0,b1,b2,b3,c0,c1,c2,c3,d0,d1,d2,d3)}
 // drop what is over, filling its place with the last one
 sweep(t){const {a,end}=this;for(let i=0;i<this.n;)if(end[i]<=t){const l=--this.n;if(i<l){a.copyWithin(i*STRIDE,l*STRIDE,(l+1)*STRIDE);end[i]=end[l];this.touch(i)}}else i++}
 begin(t){this.sweep(t);this.m=this.n}
 flush(...geos){const {buf}=this;if(this.m>this.n){this.touch(this.n);this.touch(this.m-1)}
  if(this.hi>=this.lo&&this.lo<this.m){buf.clearUpdateRanges();buf.addUpdateRange(this.lo*STRIDE,(min(this.hi,this.m-1)-this.lo+1)*STRIDE);buf.needsUpdate=true}
  this.lo=1e9;this.hi=-1;for(const g of geos)g.instanceCount=this.m}
 clear(){this.n=this.m=0}
}
// a tile of cauliflower: bumps on bumps. rg slope, b height, a slow mottle
function puffTexture(){
 const N=128,h=new Float32Array(N*N),d=new Uint8Array(N*N*4);let s=77123;const r=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
 const bumps=(n,r0,r1,amp)=>{for(let i=0;i<n;i++){const x=r()*N,y=r()*N,R=mix(r0,r1,r()),R1=floor(R),lift=r()*.25
  for(let j=-R1;j<=R1;j++)for(let k=-R1;k<=R1;k++){const q=(j*j+k*k)/(R*R);if(q>=1)continue;const p=(((floor(y)+j)%N+N)%N)*N+((floor(x)+k)%N+N)%N,v=(sqrt(1-q)*R/r1+lift)*amp;if(v>h[p])h[p]=v}}}
 bumps(46,16,30,1);const big=h.slice();h.fill(0);bumps(150,8,14,1);for(let i=0;i<h.length;i++)h[i]=big[i]*.8+h[i]*.2
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,dx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],dy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x]
  d[i*4]=128+max(-127,min(127,-dx*620));d[i*4+1]=128+max(-127,min(127,-dy*620));d[i*4+2]=255*sat(h[i]/1.2)
  d[i*4+3]=128+60*sin(x/N*2*PI+2*sin(y/N*2*PI))+60*sin(y/N*4*PI+1.5*sin(x/N*2*PI))}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
const unpack='vec3 rgb(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}'
// where a lobe is and how big. B travel, life   C first and last radius, rise a second, how quickly it gets there   D colour, seconds of fire, seed, light from below (or how solid, for a smoke screen)
const lobeHead=`attribute vec4 iA,iB,iC,iD;uniform float clock;uniform vec4 clear_;${wind}
 vec4 lobe(){float a=clock-iA.w;if(a<0.||a>=iB.w)return vec4(0.,-900.,0.,0.);
 float e=1.-exp(-iC.w*a),u=a/iB.w,s=1.-.62*smoothstep(.5,1.,u);
 vec3 P=iA.xyz+iB.xyz*e+(vec3(0.,1.,0.)+wind*.5)*iC.z*a;float R=(mix(iC.x,iC.y,e)*(1.+.25*u))*sqrt(max(0.,s))*min(1.,.35+a*14.);if(clear_.w>0.){vec3 d=normalize(cameraPosition-clear_.xyz),o=P-clear_.xyz;float t=dot(o,d);if(t>-1.2)R*=mix(1.,smoothstep(.9,2.9,length(o-d*t)-R*.35),clear_.w);}return vec4(P,R);}`
const lobeVert=`${lobeHead}${unpack}
 varying vec2 q;varying vec3 base,wp;varying vec4 k;varying vec2 off;varying float dist,near;
 void main(){
 vec4 c=lobe();float a=clock-iA.w;
 q=position.xy;base=rgb(iD.x);
 k=vec4(iD.y>0.?max(0.,1.-a/iD.y):-1.,iD.w,a/iB.w,fract(iD.z*7.13));
 // the skin boils: it slides over the lobe, fast while there is fire in it
 off=vec2(fract(iD.z*.731),fract(iD.z*.377)-(.10*a+(iD.y>0.?.22*(1.-exp(-2.*a)):0.)));
 vec4 v=viewMatrix*vec4(c.xyz,1.);vec2 sq=vec2(1.+.07*sin(iD.z*3.1),1.-.06*sin(iD.z*3.1));
 v.xyz+=position*c.w*vec3(sq,1.);
 wp=c.xyz;dist=-v.z;near=smoothstep(.018,.05,c.w/dist);gl_Position=projectionMatrix*v;
 }`
const lobeFrag=`
 uniform sampler2D puff;uniform vec3 sunV,upV;uniform vec2 haze;
 varying vec2 q;varying vec3 base,wp;varying vec4 k;varying vec2 off;varying float dist,near;
 void main(){
 vec3 base_;float r2=dot(q,q),r=sqrt(r2);
 vec4 h=texture2D(puff,q*(.27+.07*r2)*(.8+.5*k.w)+off);
 // scalloped edge, more broken with age
 if(r>.68+.44*h.b-.1*k.z||h.b+.35*(1.-r)<smoothstep(.62,1.,k.z)*1.05)discard;
 vec2 b=h.rg*2.-1.;
 // finer lumps when it is big on the screen
 if(near>.01){vec4 g=texture2D(puff,q*(.72+.2*r2)+off*1.9+.37);b=b*(1.-.25*near)+(g.rg*2.-1.)*.22*near;h.b+=(g.b-.6)*.20*near;}
 float z=sqrt(max(0.,1.-r2));
 vec3 n=normalize(vec3(q*1.1+b*.34,z+.15));
 float l=dot(n,sunV)*.8+(h.b-.55)*.55;
 float sh=smoothstep(-.55,.85,l+(h.b-.5)*.5);base_=mix(min(base,vec3(.80,.72,.68)),vec3(.60,.50,.55),.25+.55*smoothstep(.05,.7,k.z));
 vec3 c=base_*mix(vec3(.50,.44,.66),vec3(1.10,1.0,.90),sh);
 c+=vec3(.10,.055,.02)*smoothstep(.55,1.05,l)*(.4+base_);
 c*=.90+.13*h.b;c=mix(c,c*vec3(.86,.84,1.02),smoothstep(.55,1.,r));
 #ifdef SOFT
 gl_FragColor=vec4(c,k.y);
 #else
 // light from the fire below
 float under=smoothstep(.0,.12,k.y*(1.-k.z)*1.5-.45-dot(n,upV)*.7-.4*h.b);
 c=mix(c,vec3(.93,.36,.12),under*.75);
 // fire: hot all through at first, then the tops of the bumps crust over and it glows in the cracks
 if(k.x>0.){
 float t=k.x*1.5-.62*h.b+.24*z-.08;
 vec3 f=vec3(.52,.13,.10);
 f=mix(f,vec3(.86,.21,.07),smoothstep(.12,.30,t));
 f=mix(f,vec3(1.,.49,.10),smoothstep(.30,.50,t));
 f=mix(f,vec3(1.,.76,.24),smoothstep(.52,.76,t));
 f=mix(f,vec3(1.,.95,.70),smoothstep(.86,1.10,t));
 c=mix(c,f,smoothstep(.02,.16,t));}
 float hz=(1.-exp(-max(0.,dist-haze.x)*haze.y))*.66;
 c=mix(c,vec3(.99,.80,.72),hz);
 gl_FragColor=vec4(c,1.);
 #endif
 }`
const shadeFrag='varying vec2 q;void main(){if(dot(q,q)>.8)discard;gl_FragColor=vec4(1.);}'
// B speed, life   C size, height it comes to rest at   D colour, seconds it burns, seed, turns
const chipHead=`attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}
 vec3 turn(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}`
const chipBody=`
 {float a=clock-iA.w;
 if(a<0.||a>=iB.w){pos=vec3(0.,-900.,0.);}
 else{
 float rest=iC.w+iC.y*.4,h0=max(0.,iA.y-rest),tl=(iB.y+sqrt(max(0.,iB.y*iB.y+18.*h0)))/9.,v2=.34*(9.*tl-iB.y),t2=v2/4.5,b=clamp(a-tl,0.,t2),t1=min(a,tl);
 vec3 c=iA.xyz+iB.xyz*t1;c.y-=4.5*t1*t1;c.xz+=iB.xz*.42*b;c.y=max(rest,c.y)+v2*b-4.5*b*b;
 // turns a whole number of times, so it ends up lying flat
 float s=clamp(a/(tl+t2),0.,1.);vec3 ax=normalize(vec3(sin(iD.z*9.),.25,cos(iD.z*9.)));float ang=6.2832*iD.w*(1.-(1.-s)*(1.-.35*s));
 float yaw=iD.z*17.;mat3 Y=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw));
 pos=turn(Y*(pos*iC.xyz),ax,ang);nor=turn(Y*(nor/iC.xyz),ax,ang);nor=normalize(nor);
 c.y-=smoothstep(iB.w-1.4,iB.w,a)*(iC.y+.25);
 pos=pos+c;lin=pow(rgb(iD.x),vec3(2.2));
 if(a<iD.y)lin=mix(vec3(1.,.4,.05),vec3(.75,.09,.02),step(.6,a/iD.y));
 }mm=mat4(1.);}`
// B speed, life   C width, length, gravity, sort (0 streak, 1 star, 2 round ember)   D colour, drag, seed, how far to bring it forward
const streakVert=`attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}varying vec2 q;varying vec3 col;varying vec4 k;
 vec3 at(float a){float e=iD.y>0.?(1.-exp(-iD.y*a))/iD.y:a;return iA.xyz+iB.xyz*e-vec3(0.,.5*iC.z*a*a,0.);}
 void main(){float a=clock-iA.w,u=a/iB.w;q=position.xy;col=rgb(iD.x);k=vec4(u,iC.w,iD.z,0.);
 if(a<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 v=viewMatrix*vec4(at(a),1.);
 if(iC.w>.5){float s=iC.x*(iC.w>1.5?1.-u*u:(.55+.6*sqrt(u))*(1.-.55*u*u)),r=iD.z*6.283;v.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*q*s;}
 else{vec4 w=viewMatrix*vec4(at(max(0.,a-.05)),1.);vec2 d=v.xy-w.xy;float l=length(d);d=l>.0001?d/l:vec2(0.,1.);
 v.xy+=d*(q.y-1.)*.5*max(iC.x,iC.y*(1.-u*.75))+vec2(-d.y,d.x)*q.x*iC.x*(1.-u*u);}
 v.xyz*=1.-iD.w/max(1.,-v.z);
 gl_Position=projectionMatrix*v;}`
const streakFrag=`varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float r=length(q);vec3 c=col;
 if(k.y<.5){float w=abs(q.x);if(w>.5+.5*q.y||w>1.6-1.6*q.y)discard;c=mix(vec3(1.,.97,.78),col,step(.32,w+.35*(1.-q.y)*.5+k.x*.3));}
 else if(k.y<1.5){float an=atan(q.y,q.x)+k.z*9.,s=.40+.34*pow(abs(cos(an*2.5)),7.)+.26*pow(abs(cos(an*3.5+1.)),9.);if(r>s)discard;c=r<s*.62?vec3(1.,.985,.86):r<s*.82?mix(col,vec3(1.,.9,.5),.5):col;}
 else if(r>1.)discard;
 gl_FragColor=vec4(c,1.);}`
// B half sizes x and z, turn, life   C colour, strength, sort (0 shadow, 1 light, 2 shock ring), seed
const flatVert=`attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float a=clock-iA.w;q=position.xy;col=rgb(iC.x);k=vec4(iC.y,iC.z,a/iB.w,iC.w);
 if(a<0.||a>=iB.w){gl_Position=vec4(2.,2.,2.,1.);return;}
 float c=cos(iB.z),s=sin(iB.z);vec2 p=q*iB.xy;
 vec4 v=viewMatrix*vec4(iA.xyz+vec3(p.x*c-p.y*s,0.,p.x*s+p.y*c),1.);v.xyz*=1.-.25/max(1.,-v.z);gl_Position=projectionMatrix*v;}`
const flatFrag=`uniform sampler2D puff;varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float r=length(q);if(r>1.)discard;
 if(k.y<.5){float a=k.x*(.65*smoothstep(1.,.55,r)+.35*step(r,.78));gl_FragColor=vec4(col*a,a);}
 else if(k.y<1.5){float f=(1.-k.z)*(1.-k.z)*k.x,g=(1.-r)*(1.-r)*.7+.2*step(r,.62)+.2*step(r,.34);gl_FragColor=vec4(col*g*f,g*f*.5);}
 else{float an=atan(q.y,q.x),h=texture2D(puff,vec2(an*.4775,r*.35+k.w)).b,e=1.-exp(-3.6*k.z),R=e*(.8+.2*h),w=.30*(1.-k.z)*(.5+.8*h);
 float a=step(r,R)*step(R-w,r)*k.x*(1.-smoothstep(.55,1.,k.z));if(a<.01)discard;gl_FragColor=vec4(col*a,a);}
 }`
const scarVert=`attribute vec4 mark;varying vec2 q;varying vec2 s;void main(){q=mark.xy;s=mark.zw;vec4 v=viewMatrix*vec4(position,1.);v.xyz*=1.-.2/max(1.,-v.z);gl_Position=projectionMatrix*v;}`
const scarFrag=`uniform sampler2D puff;varying vec2 q;varying vec2 s;
 void main(){if(s.y<=0.)discard;
 float r=length(q),an=atan(q.y,q.x),o=fract(s.x*.6180);
 float n=texture2D(puff,vec2(an*.31831+o,r*.12+o*3.)).b,m=texture2D(puff,q*.35+o).b,ray=texture2D(puff,vec2(an*.9549+o*5.,.3+o)).b;
 float edge=.50+.38*n+.22*(ray-.5)+.12*(m-.5);
 float a=.30*step(r,edge)+.20*step(r,edge*.66+.05*(m-.5))+.14*step(r,.26+.2*(m-.5));
 // rays of soot thrown outward
 a=max(a,.28*step(.70,ray)*step(r,.60+.55*ray*n)*step(m,.8));
 // a lip of turned-up sand on the lit side
 float lip=step(abs(r-edge*.80),.045)*step(.25,dot(normalize(q),vec2(-.70,-.55)))*step(.45,m);
 vec3 c=mix(vec3(.25,.13,.11),vec3(.88,.66,.47),lip);a=max(a,lip*.5)*s.y;
 if(a<.02)discard;gl_FragColor=vec4(c*a,a);}`

// --- buildings that come apart: every part is thrown in the vertex shader, reading its place from a small table
const SLOTS=6,PARTS=512,VERTS=17000,LAST=8
const shatHead=`attribute float pid;uniform highp sampler2D partTex;uniform mat4 slotM[${SLOTS}];uniform vec4 slotA[${SLOTS}],slotD[${SLOTS}];uniform float clock;
 vec3 turn(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}`
const shatBody=`{
 int id=int(pid+.5),sl=id/${PARTS},pn=id-sl*${PARTS};
 vec4 A=texelFetch(partTex,ivec2(pn,sl*2),0),B=texelFetch(partTex,ivec2(pn,sl*2+1),0),S=slotA[sl],D=slotD[sl];
 mat4 M=slotM[sl];mat3 R=mat3(M);float a=max(0.,clock-S.x),K=S.y,gy=S.z;
 vec4 h=fract(sin(vec4(12.99,78.23,37.72,59.41)*(float(pn)*.173+S.w*.619+1.7))*4375.85);
 vec3 c=(M*vec4(A.xyz,1.)).xyz,o=R*(pos-A.xyz),n=R*nor,mid=M[3].xyz,up=vec3(0.,1.,0.);mid.y=gy;
 float hn=clamp((c.y-gy)/D.w,0.,1.),tall=clamp(D.w/16.,.35,1.);
 // the foot goes first; the floors above drop on to it and lean over before they break up
 float tb=mix(.02+.16*h.x,(.34+.62*hn+.2*h.x)*tall,smoothstep(.12,.45,hn))/sqrt(K);
 vec3 dir=normalize(D.xyz+vec3(0.,1e-3,0.)),lean=normalize(cross(up,dir)+1e-4);
 float p=min(a,tb),drop=min(c.y-gy,4.2*p*p*smoothstep(.12,.4,hn)*(1.+D.w*.03)),th=.34*p*p*smoothstep(.1,.5,hn);
 vec3 q0=turn(c-mid-up*drop,lean,th);c=mid+q0;o=turn(o,lean,th);n=turn(n,lean,th);
 float f=a-tb;
 if(f>0.){
 vec2 out2=q0.xz+D.xz*D.w*.18+(h.xy-.5)*3.;vec2 rad=out2/max(.6,length(out2));float heavy=1./(1.+.07*B.y);
 vec3 v=vec3(0.);v.xz=(rad*mix(4.5+8.5*h.y*h.y,2.+4.*h.y,hn)+D.xz*(1.+2.4*h.z))*K*heavy;
 v.y=mix(2.+8.5*h.z*h.z,-.6+3.*h.z,hn)*K*heavy;
 float rest=gy+B.x*.75+.05,h0=max(0.,c.y-rest),tl=(v.y+sqrt(max(0.,v.y*v.y+18.*h0)))/9.,tt=min(f,tl),after=f-tt;
 c+=v*tt;c.y-=4.5*tt*tt;c.y=max(rest,c.y);
 float hop=.2*(9.*tl-v.y),t3=min(after,hop/4.5);c.y+=hop*t3-4.5*t3*t3;c.xz+=v.xz*.13*(1.-exp(-3.*after));
 // tumble so that it comes down on its broad side
 float s=clamp(f/(tl+hop/4.5),0.,1.);s=s*(1.35-.35*s);
 vec3 thin=R*(B.z<.5?vec3(1.,0.,0.):B.z<1.5?up:vec3(0.,0.,1.)),ax=cross(thin,up);bool flat_=abs(thin.y)>.7;
 ax=flat_?vec3(rad.y,0.,-rad.x):normalize(ax);
 float turns=floor(h.w*(B.y>5.?1.6:2.7)),ang=(flat_?0.:1.5708*(h.x>.5?1.:-1.))+6.2832*turns;
 vec3 tip=normalize(vec3(h.z-.5,.01,h.x-.5));
 o=turn(turn(turn(o,ax,ang*s),up,(h.y-.5)*2.6*s),tip,.2*s);n=turn(turn(turn(n,ax,ang*s),up,(h.y-.5)*2.6*s),tip,.2*s);
 float go=B.w>.5?3.4:5.;c.y-=smoothstep(go+1.2*h.x,go+2.4+.5*h.x,a)*(2.2*B.x+.6);
 lin*=1.-(.25+.3*h.w)*clamp(f*1.4,0.,1.);
 }
 if(clock<S.x-.001||a>${LAST}.)o=vec3(0.),c=vec3(0.,-900.,0.);
 pos=c+o;nor=n;mm=mat4(1.);}`

export function createBoom(world,groundAt,paper,F3){
 const clock={value:0},clear_={value:new T.Vector4()},puff={value:puffTexture()},sun=paper.sun,sunV={value:new T.Vector3()},upV={value:new T.Vector3(0,1,0)},haze=paper.env.haze
 let now=0,D=150,LX=0,LZ=0,full=false,wrecks=0,crowd=0;const back=new T.Vector3(0,.8,.6)
 const add=(mesh,name,order=0)=>{mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=order;world.add(mesh);return mesh}
 const igeo=(pos,idx)=>{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(idx)g.setIndex(idx);g.instanceCount=0;return g}
 const quad=()=>igeo([-1,-1,0,1,-1,0,1,1,0,-1,1,0],[0,1,2,0,2,3])
 // half a ball facing the camera: 7 + 21 + 28 triangles
 const dome=()=>{const p=[0,0,1],ix=[],ring=(n,r,z,o)=>{for(let i=0;i<n;i++){const a=(i+o)/n*2*PI;p.push(cos(a)*r,sin(a)*r,z)}};ring(7,.52,.85,0);ring(14,.87,.49,0);ring(14,1.06,-.02,.5)
  for(let i=0;i<7;i++){const j=(i+1)%7,a=1+i,b=1+j,c=8+i*2,d=8+i*2+1,e=8+j*2;ix.push(0,a,b,a,c,d,a,d,b,b,d,e)}
  for(let i=0;i<14;i++){const j=(i+1)%14,a=8+i,b=8+j,c=22+i,d=22+j;ix.push(a,c,b,b,c,d)}return igeo(p,ix)}
 const keep={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}
 // --- lobes, and their shadows: one flat disc each, turned to the sun
 const lobes=new Pool(720),gl=lobes.bind(dome()),gls=lobes.bind(quad()),lu={clock,clear_,puff,sunV,upV,haze}
 add(new T.Mesh(gl,new T.ShaderMaterial({uniforms:lu,vertexShader:lobeVert,fragmentShader:lobeFrag})),'Lobes')
 const sm=new T.ShaderMaterial({uniforms:{clock,clear_},vertexShader:`${lobeHead}varying vec2 q;void main(){vec4 c=lobe();q=position.xy;vec4 v=viewMatrix*vec4(c.xyz,1.);v.xy+=q*c.w;gl_Position=projectionMatrix*v;}`,fragmentShader:'#include <packing>\nvarying vec2 q;void main(){if(dot(q,q)>.8)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}'})
 const shades=add(new T.Mesh(gls,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false})),'Lobe_shadows');shades.castShadow=true;shades.customDepthMaterial=sm
 // smoke screens: the same lobes, half see-through, nearest first so that only the front one of a heap shows
 const veil=new Pool(260),gv=veil.bind(dome())
 add(new T.Mesh(gv,new T.ShaderMaterial({uniforms:lu,defines:{SOFT:1},vertexShader:lobeVert,fragmentShader:lobeFrag.replace('gl_FragColor=vec4(c,k.y);','gl_FragColor=vec4(c*k.y,k.y);'),...keep,depthWrite:true,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor})),'Smoke_screens',6)
 // --- chips: a lump with no square corners
 const chips=new Pool(420),gc=(()=>{const b=new T.BoxGeometry(1,1,1).toNonIndexed(),p=b.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=(x>0?1:0)+(y>0?2:0)+(z>0?4:0);p.setXYZ(i,x*(.72+.5*hash(k)),y*(.8+.4*hash(k+20)),z*(.7+.55*hash(k+40)))}b.computeVertexNormals()
  const g=igeo(p.array);g.setAttribute('normal',b.attributes.normal);g.setAttribute('color',new T.BufferAttribute(new Float32Array(p.count*3).fill(.3),3));return chips.bind(g)})()
 paper.hook(add(new T.Mesh(gc,paper.paintWith({head:chipHead,body:chipBody,uniforms:{clock}})),'Chips'))
 const streaks=new Pool(900),gs=streaks.bind(quad());add(new T.Mesh(gs,new T.ShaderMaterial({uniforms:{clock},vertexShader:streakVert,fragmentShader:streakFrag,side:T.DoubleSide,...keep})),'Streaks',8)
 const flats=new Pool(420),gf=flats.bind(quad().rotateX(0));add(new T.Mesh(gf,new T.ShaderMaterial({uniforms:{clock,puff},vertexShader:flatVert,fragmentShader:flatFrag,side:T.DoubleSide,...keep})),'Flats',2)
 // --- scars: a small cloth of nine points each, laid on the ground
 const SCARS=160,sp=new Float32Array(SCARS*27),sk=new Float32Array(SCARS*36),si=[],burnt=[];let scarN=0
 for(let i=0;i<SCARS;i++)for(let y=0;y<2;y++)for(let x=0;x<2;x++){const a=i*9+y*3+x;si.push(a,a+3,a+1,a+1,a+3,a+4)}
 const gm=new T.BufferGeometry(),spA=new T.BufferAttribute(sp,3),skA=new T.BufferAttribute(sk,4);gm.setAttribute('position',spA);gm.setAttribute('mark',skA);gm.setIndex(si);gm.setDrawRange(0,0)
 add(new T.Mesh(gm,new T.ShaderMaterial({uniforms:{puff},vertexShader:scarVert,fragmentShader:scarFrag,side:T.DoubleSide,...keep})),'Scars',1)
 // --- shattered buildings: one mesh for up to six of them
 const vp=new Float32Array(SLOTS*VERTS*3),vn=new Float32Array(vp.length),vc=new Float32Array(vp.length),vi=new Float32Array(SLOTS*VERTS),AT=[[vp,3],[vn,3],[vc,3],[vi,1]].map(([a,n])=>{const b=new T.BufferAttribute(a,n);b.setUsage(T.DynamicDrawUsage);return b})
 const pt=new Float32Array(PARTS*SLOTS*2*4),partTex=new T.DataTexture(pt,PARTS,SLOTS*2,T.RGBAFormat,T.FloatType);partTex.needsUpdate=true
 const su={clock,partTex:{value:partTex},slotM:{value:Array.from({length:SLOTS},()=>new T.Matrix4())},slotA:{value:Array.from({length:SLOTS},()=>new T.Vector4(-99,1,0,0))},slotD:{value:Array.from({length:SLOTS},()=>new T.Vector4(1,0,0,10))}}
 const smat=paper.paintWith({head:shatHead,body:shatBody,uniforms:su});smat.side=smat.userData.depth.side=T.DoubleSide
 const sgeo=()=>{const g=new T.BufferGeometry();['position','normal','color','pid'].forEach((k,i)=>g.setAttribute(k,AT[i]));const x=new T.BufferAttribute(new Uint32Array(SLOTS*VERTS),1);x.setUsage(T.DynamicDrawUsage);g.setIndex(x);g.setDrawRange(0,0);return g}
 const g1=sgeo(),falls=paper.hook(add(new T.Mesh(g1,smat),'Falling'));falls.visible=false
 const slots=Array.from({length:SLOTS},()=>null);let listed='',cast=0,warm=4
 // which triangles to draw: all of them near, only the big parts from high up and in the shadow
 const relist=()=>{if(warm>0&&!--warm)listed='';const far=D>190,key=slots.map(s=>s?s.no+(now-s.t>6?'o':''):'-').join()+far;if(key===listed)return;listed=key
  for(const [g,big] of [[g1,far]]){const ix=g.index.array;let k=0;for(let i=0;i<SLOTS;i++){const s=slots[i];if(!s)continue;const only=big||now-s.t>6;for(const [f,n,small] of s.runs){if(only&&small)continue;for(let v=i*VERTS+f,e=v+n;v<e;v++)ix[k++]=v}}
   g.index.clearUpdateRanges();if(k){g.index.addUpdateRange(0,k);g.index.needsUpdate=true}g.setDrawRange(0,k)}
  falls.visible=warm>0||k1()}
 const k1=()=>g1.drawRange.count>0

 // --- small tools. A burst draws its numbers from its own seed
 let S=1,dense=false;const R=()=>((S=(Math.imul(S,1664525)+1013904223)>>>0)/4294967296),RR=(a,b)=>a+(b-a)*R(),pick=a=>a[floor(R()*a.length)]
 // in a crowded sky some lobes are left out, so ten blasts at once cost about what five do
 const lobe=(t,x,y,z,dx,dy,dz,life,r0,r1,rise,drag,col,heat=0,under=0)=>{const drop=R()<(dense?.25:.7)*sat((lobes.n-260)/300),sd=R()*50;if(!drop)lobes.add(x,y,z,t,dx,dy,dz,life,r0,r1,rise,drag,col,heat,sd,under)}
 const chip=(t,x,y,z,vx,vy,vz,life,a,b,c,rest,col,burn=0,turns=2)=>chips.add(x,y,z,t,vx,vy,vz,life,a,b,c,rest,col,burn,R()*6,turns)
 const streak=(t,x,y,z,vx,vy,vz,life,w,len,col=0xff9a2e,grav=GRAV,drag=1.6)=>streaks.add(x,y,z,t,vx,vy,vz,life,w,len,grav,0,col,drag,0,0)
 const star=(t,x,y,z,r,life,col=0xffa52e,fwd=r)=>streaks.add(x,y,z,t,0,0,0,life,r,0,0,1,col,0,R(),fwd)
 const flat=(t,x,y,z,r,life,col,op,sort)=>flats.add(x,y,z,t,r,r,R()*6,life,col,op,sort,R(),0,0,0,0)
 const sparks=(t,x,y,z,n,v,life,w,len,up=.35)=>{for(let i=0;i<n;i++){const a=R()*2*PI,e=RR(up-.35,1),c=sqrt(max(0,1-e*e)),s=v*RR(.55,1.25);streak(t+R()*.04,x,y,z,cos(a)*c*s,e*s,sin(a)*c*s,life*RR(.55,1.2),w*RR(.7,1.2),len*RR(.7,1.4),R()<.35?0xffd45e:0xff8a26)}}
 // a piece thrown in an arc with puffs left along its way
 const thrown=(t,x,y,z,vx,vy,vz,size,col,burn,n,g,rs)=>{const rest=groundAt(x+vx*1.6,z+vz*1.6),h=max(0,y-rest),tl=(vy+sqrt(vy*vy+2*GRAV*h))/GRAV
  chip(t,x,y,z,vx,vy,vz,tl+RR(6,9),size*RR(1,1.7),size*RR(.35,.6),size*RR(.8,1.3),rest,col,burn,1+floor(R()*3))
  for(let i=1;i<=n;i++){const a=.06+min(tl*.9,1.45)*(i-.5)/n,q=1-.6*i/n;lobe(t+a+.03,x+vx*a,y+vy*a-GRAV/2*a*a,z+vz*a,WX*.3,.4,WZ*.3,RR(.6,.8),rs*q*.8,rs*q*1.15,.5,3,g?(i%2?SOOT2:SOOT3):TAN,g?.3:0)}return tl}
 // low dust running outward along the ground
 const skirt=(t,x,z,n,r0,reach,size,life,drag=2.6,cols=[TAN,TAN2,TAN],lift=.06)=>{for(let i=0;i<n;){const a0=R()*2*PI,far=RR(.45,1.2),m=min(n-i,1+floor(R()*4)),big=RR(.85,1.5);for(let j=0;j<m;j++,i++){
  const a=a0+(j?RR(-.38,.38):0),c=cos(a),s=sin(a),d=reach*far*(j?RR(.72,1.12):1),q=size*big*(j?RR(.4,.8):1),gx=x+c*r0,gz=z+s*r0;lobe(t+R()*.08,gx,groundAt(gx,gz)+q*.1,gz,c*d,d*lift*R(),s*d,life*RR(.75,1.15)*(j?.85:1),q*.35,q,.18,drag,pick(cols))}}}
 // a rolling ball of fire that turns to smoke
 const fireball=(t,x,y,z,n,k,life,heat,up=1,dx=0,dz=0)=>{for(let i=0;i<n;i++){const a=i*2.4+R(),e=RR(-.25,1),c=sqrt(1-e*e),d=k*RR(.75,1.35),q=RR(.62,1.05)*k;
  lobe(t+R()*.05,x,y,z,cos(a)*c*d+dx*k,(e*.8+.35)*d*up,sin(a)*c*d+dz*k,life*RR(.7,1.2),q*.42,q,k*.42*up,4.2,pick([SOOT,SOOT,SOOT2,SOOT3]),heat*RR(.7,1.35),.9)}}
 const pop=(t,x,y,z,k)=>{star(t,x,y,z,1.9*k,.12);fireball(t,x,y,z,4,1.15*k,1.3,.5);sparks(t,x,y,z,6,11*sqrt(k),.6,.1*k,1.6*k);flat(t,x,groundAt(x,z)+.1,z,7*k,.4,0xff8a3a,.5,1);chip(t,x,y,z,RR(-5,5),RR(6,11),RR(-5,5),6,.5*k,.2*k,.4*k,groundAt(x,z),0x3a3038,.9,3)}
 const quakes=[];const quake=(t,x,z,p,len=.5)=>{quakes.push({t,x,z,p,len});if(quakes.length>24)quakes.shift()}
 const burners=[];const burner=(t,x,y,z,k,dur,id)=>{burners.push({t,x,y,z,k,dur,id});if(burners.length>24)burners.shift()}

 const KINDS={
  muzzle(t,x,y,z,k,e){if(D>300&&R()<.5)return;star(t,x,y,z,.5+1.15*k,.085,e.tool==='rail'?0x7fdcff:0xffa030,.6);if(k>.55&&D<190)lobe(t,x,y,z,WX*.4,.5,WZ*.4,.55,.14*k,.5*k,.5,5,CREAM)},
  hit(t,x,y,z,k){const n=D<130?3:2;for(let i=0;i<n;i++){const a=R()*6.283;streak(t,x,y+.4,z,cos(a)*5,RR(3,8),sin(a)*5,.26,.09,1.1)}if(D<210)lobe(t,x,y+.1,z,0,.5,0,RR(.45,.7),.12,.34+.3*min(1,k),.5,6,R()<.5?TAN:TAN2)},
  shell(t,x,y,z,k){
   const g=groundAt(x,z),q=sqrt(k);star(t,x,g+.8*k,z,2.6*k,.12);flat(t,x,g+.1,z,8.5*k,.4,0xff9040,.6,1);flat(t,x,g+.08,z,6*k,.6,0xecc79c,.7,2)
   fireball(t,x,g+.6*k,z,6,1.35*k,1.0,.80)
   // the fountain: earth thrown straight up, hanging, falling back
   for(let i=0;i<6;i++){const a=R()*6.283,u=i/6;lobe(t+u*.09,x,g+.2,z,cos(a)*(1.5-u)*k,(1.2+3.9*u)*k,sin(a)*(1.5-u)*k,RR(1.1,1.7),.35*k,(1.25-.55*u)*k,.1,3.4,i%2?EARTH:EARTH2)}
   for(let i=0;i<7;i++){const a=R()*6.283,v=RR(1.5,4.5)*q;chip(t,x,g+.4,z,cos(a)*v,RR(6,12.5)*q,sin(a)*v,RR(4,6),RR(.2,.55)*k,RR(.15,.35)*k,RR(.2,.5)*k,g,i%3?0x7a4c36:0x5a3a34)}
   sparks(t,x,g+.4,z,9,14*q,.42,.1*k,1.7*k,.6);skirt(t,x,z,5,.5*k,3.8*k,.7*k,.9);quake(t,x,z,.22*k)},
  marine(t,x,y,z,k,e){
   const g=groundAt(x,z),d=e.dir;for(let i=0;i<4;i++){const a=R()*6.283;lobe(t,x,g+.4,z,cos(a)*1.1+(d?d.x:0),RR(.2,1.2),sin(a)*1.1+(d?d.z:0),RR(.7,1.1),.25,RR(.5,.8),.4,4,i%2?TAN:TAN2)}
   for(let i=0;i<4;i++)chip(t,x,y,z,RR(-3,3)+(d?d.x*3:0),RR(4,8),RR(-3,3)+(d?d.z*3:0),RR(4,6),RR(.2,.42),RR(.12,.2),RR(.18,.4),g,[0xd8d2c8,0x4a4650,0xd0702c,0x8c8890][i])
   sparks(t,x,y,z,3,7,.3,.07,.9)},
  vehicle(t,x,y,z,k,e){
   const g=groundAt(x,z),dx=e.dir?e.dir.x:0,dz=e.dir?e.dir.z:0,q=sqrt(k)
   star(t,x,y+.5*k,z,5.2*k,.13);flat(t,x,g+.1,z,14*k,.6,0xff7a30,.55,1);flat(t,x,g+.08,z,11*k,.75,0xefcfa6,.75,2)
   fireball(t,x,y+.2*k,z,11,2.5*k,2.3,.72,1,dx*.4,dz*.4)
   // fire carried up after the first ball, and the black head of the column
   for(let i=0;i<6;i++)lobe(t+.12+i*.13,x,y+.5*k,z,RR(-1,1)*k,(2.2+i*1.15)*k,RR(-1,1)*k,RR(1.9,2.7),.8*k,RR(1.35,2)*k,1.5*k,1.6,i%2?SOOT:SOOT2,.75-.06*i,1)
   skirt(t+.03,x,z,11,1.6*k,6.2*k,1.35*k,1.7)
   sparks(t,x,y,z,17,21*q,.62,.15*k,2.9*k,.3)
   for(let i=0;i<9;i++){const a=R()*6.283,v=RR(2.5,8)*q,s=RR(.35,.95)*k,up=RR(5.5,13)*q,far=i<4
    if(far)thrown(t,x,y,z,cos(a)*v*1.25+dx*3,up,sin(a)*v*1.25+dz*3,s*1.1,pick([0x4a3f47,0x7b6a5c,0xb9552e]),1.1,D<230?11:5,1,.85*k)
    else chip(t,x,y,z,cos(a)*v+dx*2,up,sin(a)*v+dz*2,RR(5,8),s,s*.3,s*RR(.7,1.3),g,pick([0x4a3f47,0x6b5a50,0x382f38,0xa06038]),.5,1+floor(R()*3))}
   // ammunition cooking off
   const n=1+(R()<.6?1:0);for(let i=0;i<n;i++)pop(t+RR(.6,.95)+i*.75,x+RR(-1.4,1.4)*k,y+RR(0,1)*k,z+RR(-1.4,1.4)*k,.75*k*RR(.8,1.15))
   quake(t,x,z,.5*k)},
  air(t,x,y,z,k,e){
   const g=groundAt(x,z),q=sqrt(k),dx=e.dir?e.dir.x:0,dz=e.dir?e.dir.z:0
   star(t,x,y,z,5*k,.13);flat(t,x,g+.1,z,13*k,.5,0xff8f40,.4,1);fireball(t,x,y,z,10,2.3*k,1.9,.65,.75);sparks(t,x,y,z,16,19*q,.7,.14*k,2.6*k,-.4)
   for(let i=0;i<8;i++){const a=R()*6.283,v=RR(2,7)*q;thrown(t,x,y,z,cos(a)*v+dx*3,RR(-1,6)*q,sin(a)*v+dz*3,RR(.4,.95)*k,pick([0x4a3f47,0x7b6a5c,0x382f38]),i<5?2.6:0,i<5?10:0,1,.85*k)}
   quake(t,x,z,.35*k);
   // what is left of the hull hits the ground
   skirt(t+1.25,x+dx*2,z+dz*2,8,1*k,4*k,1.1*k,1.4);flat(t+1.25,x+dx*2,g+.08,z+dz*2,7*k,.6,0xecc79c,.6,2)},
  building(t,x,y,z,k,e){
   const g=groundAt(x,z),dx=e.dir?e.dir.x:0,dz=e.dir?e.dir.z:0,q=sqrt(k)
   star(t,x-dx*3,g+2,z-dz*3,4.2*k,.13);flat(t,x,g+.1,z,17*k,.6,0xff9a50,.5,1);flat(t+.05,x,g+.08,z,14*k,.9,0xefcfa6,.55,2)
   fireball(t,x-dx*2,g+2,z-dz*2,6,2.1*k,2,.6)
   // the wave along the ground, then the slower heap that climbs over where it stood
   skirt(t+.05,x,z,15,3.4*q,9.5*q,2.5*q,3.4,1.7,[TAN,TAN2,TAN,EARTH],.1)
   for(let i=0;i<13;i++){const a=R()*6.283,u=i/13,d=RR(1,5)*q;lobe(t+.35+u*1.15,x+cos(a)*2*q,g+1,z+sin(a)*2*q,cos(a)*d+dx*2,(1.2+5.5*u)*q,sin(a)*d+dz*2,RR(3.2,5),1.1*q,RR(2.1,3.4)*q,.75,1.3,i%4===3?SOOT3:pick([TAN,TAN2,EARTH]),0,i%3===0?.7:0)}
   for(let i=0;i<5;i++){const a=R()*6.283;lobe(t+.5+i*.42,x+cos(a)*3.4*q,g+1.2,z+sin(a)*3.4*q,RR(-1,1),2.6*q,RR(-1,1),RR(1.3,1.9),.7*q,1.7*q,1.2,2.2,SOOT,.95,1)}
   sparks(t+.05,x,g+3,z,14,17*q,.7,.14*q,2.4*q)
   for(let i=0;i<12;i++){const a=R()*6.283,v=RR(3,9.5)*q,s=RR(.3,.9)*q,c=pick([0x9a5a3c,0x7a4a3a,0xcfae8a,0x4c4048]);if(i<4)thrown(t+.05,x,g+3,z,cos(a)*v+dx*3,RR(6,12)*q,sin(a)*v+dz*3,s,c,0,4,0,.9*q);else chip(t+R()*.5,x,g+3,z,cos(a)*v+dx*3,RR(3,10)*q,sin(a)*v+dz*3,RR(5,8),s,s*.45,s*RR(.7,1.4),g,c,0,1+floor(R()*3))}
   api.scar({x,z},7.5*q,e.seed);burner(t+.8,x+RR(-2,2),g+.6,z+RR(-2,2),1.05*q,26,e.seed+31);burner(t+1.4,x+RR(-5,5),g+.4,z+RR(-5,5),.6*q,15,e.seed+77);quake(t,x,z,.8*k,.9)},
  fuel(t,x,y,z,k,e){
   // the biggest thing in the game. q is the radius of the burning cap, about 8.5 m for a tank farm
   const g=groundAt(x,z),q=6.2*sqrt(k)
   star(t,x,g+3,z,1.5*q,.15);flat(t,x,g+.12,z,4.6*q,1.3,0xff7a30,.6,1);flat(t,x,g+.08,z,3.6*q,1.3,0xf2d3ab,.8,2)
   // first ball, low and wide
   for(let i=0;i<13;i++){const a=i*2.4+R()*.5,e2=RR(0,.75),d=RR(.55,1.05)*q;lobe(t+R()*.06,x,g+2,z,cos(a)*d*sqrt(1-e2*e2),e2*d,sin(a)*d*sqrt(1-e2*e2),RR(1.7,2.6),.2*q,RR(.36,.52)*q,.6,4,pick([SOOT,SOOT2]),RR(.85,1.25),1)}
   // the cap: a ring that climbs and spreads, with a crown over it
   for(let i=0;i<13;i++){const a=(i+R()*.6)/13*6.283,d=RR(.85,1.1)*q;lobe(t+.1+R()*.1,x,g+3,z,cos(a)*d,RR(1.45,1.75)*q,sin(a)*d,RR(5,6.8),.24*q,RR(.44,.6)*q,1.15,.95,pick([SOOT,SOOT,SOOT2,SOOT3]),RR(1.9,2.7),1)}
   for(let i=0;i<8;i++){const a=R()*6.283,d=RR(.1,.6)*q;lobe(t+.08+R()*.12,x,g+3,z,cos(a)*d,RR(1.95,2.45)*q,sin(a)*d,RR(5,6.6),.26*q,RR(.5,.66)*q,1.25,1,pick([SOOT,SOOT2]),RR(1.7,2.5),1)}
   // the stem
   for(let i=0;i<11;i++)lobe(t+.25+i*.17,x+RR(-1,1),g+1.5,z+RR(-1,1),RR(-.12,.12)*q,RR(.5,1.5)*q,RR(-.12,.12)*q,RR(2.6,3.8),.2*q,RR(.27,.36)*q,1.5,1.3,i%2?SOOT:SOOT2,RR(1,1.5),1)
   skirt(t+.05,x,z,18,.5*q,2*q,.33*q,2.7,2)
   sparks(t,x,g+3,z,30,30,.9,.22,4.4,.3)
   // burning drops
   for(let i=0;i<15;i++){const a=(i+R())/15*6.283,v=RR(4,11.5);thrown(t+.04,x,g+3,z,cos(a)*v,RR(7,14.5),sin(a)*v,RR(.45,1),pick([0x4a3f47,0x7b6a5c,0x382f38]),3.4,D<230?9:5,1,1.4)}
   const o=R()*6;for(let i=0;i<3;i++){const a=o+i*2.1;pop(t+.9+i*.8+R()*.3,x+cos(a)*.5*q,g+1.5,z+sin(a)*.5*q,1.7);burner(t+1.6+i*.3,x+cos(a)*RR(.55,.9)*q,g+.4,z+sin(a)*RR(.55,.9)*q,RR(.7,1),24+i*4,e.seed+i*13)}
   burner(t+1.2,x,g+.8,z,3.7*sqrt(k/1.9),46,e.seed+5);api.scar({x,z},1.35*q,e.seed);quake(t,x,z,1.2,1.3)},
  beacon(t,x,y,z,k){star(t,x,y,z,4*k,.14);flat(t,x,groundAt(x,z)+.1,z,13*k,.6,0xff8f40,.5,1);fireball(t,x,y,z,9,2.3*k,2.2,.8);sparks(t,x,y,z,12,20,.7,.17*k,2.8*k,-.1);skirt(t,x,z,6,2*k,5*k,1.2*k,1.6)
   for(let i=0;i<4;i++){const a=R()*6.283,v=RR(3,9);thrown(t,x,y,z,cos(a)*v,RR(4,11),sin(a)*v,RR(.4,.9)*k,pick([0x4a3f47,0x7b6a5c]),1.4,4,1,.7*k)}quake(t,x,z,.6)}
 }
 // the fires and smoke of one wreck for this frame. burn 1 is a blaze, 0 a thin smoulder
 function smoulder(x,y,z,k,burn,id,age){
  wrecks++;k*=1+.45*sat((D-180)/180);const near=D<125,room=max(3,floor(230/max(1,crowd))),n=burn>.02?min(room,near?11:D<210?9:6):min(room,D<210?4:2),P=burn>.02?4.2:4.6,kk=k*(.36+.64*burn),wide=.35+.65*burn
  for(let j=0;j<n;j++){const f=now/P+j/n+hash(id*1.7+j)*.07,u=floor(f),h=hash(u*3.7+j*11.3+id),h2=hash(h*91.7+j);if((f-u)*P>age)continue
   lobes.now(x+(h-.5)*k*wide,y+.5*k,z+(h2-.5)*k*wide,now-(f-u)*P,(h2-.5)*3.2*k*wide,(1.2+1.2*h)*kk,(hash(h2*37)-.5)*3.2*k*wide,P,.66*kk,(1.2+1.2*h*h2+.6*h)*kk,(2.4+.7*h2)*kk,.7,burn>.3?(h<.6?SOOT:SOOT2):h<.5?SOOT3:GREY,0,burn)}
  if(burn<=.02)return
  const m=near&&crowd<16?13:D<210&&crowd<30?6:3,kb=k*(.5+.5*burn);for(let j=0;j<m;j++){const Q=.52+.25*hash(j*3.1+id),f=now/Q+hash(j*9.7+id),u=floor(f),h=hash(u*5.1+j*7.7+id),h2=hash(h*57.3+j),e=1-Math.abs(h-.5)*1.3;
   lobes.now(x+(h-.5)*2.3*k,y-.1*k,z+(h2-.5)*2.6*k,now-(f-u)*Q,(.5-h)*.7*kb,.5*kb,(.5-h2)*.7*kb,Q,(.50*e+.12)*kb,(.16*e+.05)*kb,(3.0*e+.8)*kb,4,SOOT2,Q*1.35,1)}
  if(D<210)for(let j=0;j<3;j++){const Q=1.5,f=now/Q+j/3+id*.31,u=floor(f),h=hash(u*2.3+j*3.3+id);streaks.now(x+(h-.5)*2*k,y+k,z+(hash(h*33)-.5)*2*k,now-(f-u)*Q,WX*2+(h-.5)*3,3.5+2*h,WZ*2+(hash(h*71)-.5)*3,Q,.13*k,0,0,2,0xffa83c,0,0,0)}
  flats.now(x,groundAt(x,z)+.1,z,now,6*k,6*k,0,1,0xff7a30,.36*burn*(.9+.1*sin(now*4+id)),1,0,0,0,0,0)
 }
 const seen=new Map()
 const api={keepClear:clear_,
  begin(t,cam,look){
   now=t;clock.value=t;if(look){D=look.d;LX=-look.y;LZ=-look.x}
   if(cam){const e=cam.matrixWorld.elements;back.set(e[8],e[9],e[10]);sunV.value.copy(sun).transformDirection(cam.matrixWorldInverse);upV.value.set(e[1],e[5],e[9])}
   for(const p of [lobes,veil,chips,streaks,flats])p.begin(t);full=lobes.n>330;crowd=wrecks;wrecks=0
   for(let i=0;i<SLOTS;i++)if(slots[i]&&t-slots[i].t>LAST)slots[i]=null
   for(let i=burners.length-1;i>=0;i--){const b=burners[i],a=t-b.t;if(a>b.dur+8){burners.splice(i,1);continue}
    if(a<0||hypot(b.x-LX,b.z-LZ)>D*.95+12)continue;api.fire(b.x,b.y,b.z,b.k,a,b.dur,b.id)}},
  end(){lobes.flush(gl,gls);veil.flush(gv);chips.flush(gc);streaks.flush(gs);flats.flush(gf);relist()},
  // one-off, starting at time e.t: {kind, t, p, k: size (1 = a Mek), seed, dir or null, tool}
  burst(e){const f=KINDS[e.kind];if(!f)return;S=(Math.imul((e.seed|0)+7,2654435761)^Math.imul(floor(e.t*60)+3,40503)^floor((e.p.x*13+e.p.z*7)*4))>>>0;R();R();dense=e.kind==='fuel';f(e.t,e.p.x,e.p.y,e.p.z,e.k,e)},
  // break a structure into its parts
  shatter({geometry,matrix,t,dir,k=1,seed=0}){
   const n=min(VERTS,geometry.attributes.position.count),P=geometry.attributes.position.array;let i=slots.indexOf(null);if(i<0){i=0;for(let j=1;j<SLOTS;j++)if(slots[j].t<slots[i].t)i=j}
   const v0=i*VERTS,o=v0*3,pieces=geometry.userData.pieces||[[0,n,0]],runs=[];const N3=geometry.attributes.normal.array,C3=geometry.attributes.color.array;let tail=n;vp.set(P.subarray(0,n*3),o);vn.set(geometry.attributes.normal.array.subarray(0,n*3),o);vc.set(geometry.attributes.color.array.subarray(0,n*3),o)
   let id=0,top=1,wx0=1e9,wx1=-1e9,wz0=1e9,wz1=-1e9
   const lo=[0,0,0],hi=[0,0,0]
   const store=(small)=>{const q=(i*2*PARTS+id)*4,w=((i*2+1)*PARTS+id)*4,ex=hi[0]-lo[0],ey=hi[1]-lo[1],ez=hi[2]-lo[2],m=min(ex,ey,ez)
    pt[q]=(lo[0]+hi[0])/2;pt[q+1]=(lo[1]+hi[1])/2;pt[q+2]=(lo[2]+hi[2])/2;pt[w]=m/2;pt[w+1]=max(ex,ey,ez);pt[w+2]=ey<=m*1.35?1:ex===m?0:2;pt[w+3]=small?1:0;id++}
   const wide=(s,e)=>{lo[0]=lo[1]=lo[2]=1e9;hi[0]=hi[1]=hi[2]=-1e9;for(let v=s*3,z=e*3;v<z;v+=3){const x=P[v],y=P[v+1],w=P[v+2];if(x<lo[0])lo[0]=x;if(x>hi[0])hi[0]=x;if(y<lo[1])lo[1]=y;if(y>hi[1])hi[1]=y;if(w<lo[2])lo[2]=w;if(w>hi[2])hi[2]=w}}
   const boxy=(f,c)=>{for(let v=f*3,e=(f+c)*3;v<e;v++){const r=v%3,q=P[v];if(q-lo[r]>.02&&hi[r]-q>.02)return false}return true}
   for(const [f,c,small] of pieces){if(f+c>n||id>=PARTS-20)break
    wide(f,f+c);runs.push([f,c,small]);top=max(top,hi[1]);wx0=min(wx0,lo[0]);wx1=max(wx1,hi[0]);wz0=min(wz0,lo[2]);wz1=max(wz1,hi[2])
    const ex=hi[0]-lo[0],ey=hi[1]-lo[1],ez=hi[2]-lo[2]
    // a big plain box (a roof, a floor, a wall) breaks across into uneven blocks. Its place in the buffer takes the first, the rest go on the end
    if(c===36&&max(ex,ey,ez)>5.5&&boxy(f,c)){
     const L0=lo.slice(),E=[ex,ey,ez],cut=E.map(e=>{const m=min(4,max(1,Math.round(e/4)));const o=[0];for(let j=1;j<m;j++)o.push((j+(hash(id*3.1+j*7.3+e)-.5)*.5)/m);o.push(1);return o})
     let first=true;for(let a=0;a<cut[0].length-1;a++)for(let b=0;b<cut[1].length-1;b++)for(let d=0;d<cut[2].length-1;d++){
      const w=first?v0+f:v0+tail;if(!first){if(tail+36>VERTS||id>=PARTS-20)continue;tail+=36;runs.push([w-v0,36,small])}first=false
      const A=[cut[0][a],cut[1][b],cut[2][d]],Z=[cut[0][a+1],cut[1][b+1],cut[2][d+1]]
      for(let v=0;v<36;v++)for(let r=0;r<3;r++){const u=E[r]>1e-4?(P[(f+v)*3+r]-L0[r])/E[r]:0,q=(w+v)*3+r;vp[q]=L0[r]+E[r]*(A[r]+(Z[r]-A[r])*u);vn[q]=N3[(f+v)*3+r];vc[q]=C3[(f+v)*3+r]}
      for(let r=0;r<3;r++){lo[r]=L0[r]+E[r]*A[r];hi[r]=L0[r]+E[r]*Z[r]}vi.fill(i*PARTS+id,w,w+36);store(small)}
     continue}
    // a big rounded part (a dome, a drum) is a shell: it cracks into staves
    if(c>72&&max(ex,ey,ez)>4.2&&!small){
     const cx=(lo[0]+hi[0])/2,cz=(lo[2]+hi[2])/2,cy=lo[1]+ey*.55,ns=max(ex,ez)>9?6:4,two=ey>3.5?2:1,B=Array.from({length:ns*two},()=>[1e9,1e9,1e9,-1e9,-1e9,-1e9,0]),key=new Uint8Array(c/3)
     for(let a=0;a<c;a+=3){const v=(f+a)*3,mx=(P[v]+P[v+3]+P[v+6])/3-cx,my=(P[v+1]+P[v+4]+P[v+7])/3,mz=(P[v+2]+P[v+5]+P[v+8])/3-cz,b=min(ns-1,floor((Math.atan2(mz,mx)/(2*PI)+.5)*ns))+(two>1&&my>cy?ns:0),w=B[b];key[a/3]=b;w[6]++
      for(let j=0;j<9;j++){const x=P[v+j],r=j%3;if(x<w[r])w[r]=x;if(x>w[r+3])w[r+3]=x}}
     const at=[];for(const w of B){at.push(id);if(w[6]){lo[0]=w[0];lo[1]=w[1];lo[2]=w[2];hi[0]=w[3];hi[1]=w[4];hi[2]=w[5];store(0)}}
     for(let a=0;a<c;a+=3){const q=v0+f+a;vi[q]=vi[q+1]=vi[q+2]=i*PARTS+at[key[a/3]]}
    }else{vi.fill(i*PARTS+id,v0+f,v0+f+c);store(small)}}
   for(const [b,s] of [[AT[0],3],[AT[1],3],[AT[2],3],[AT[3],1]]){b.addUpdateRange(v0*s,tail*s);b.needsUpdate=true}partTex.needsUpdate=true
   const m=matrix.elements,gy=groundAt(m[12],m[14]);su.slotM.value[i].copy(matrix);su.slotA.value[i].set(t,k,gy,(seed*7.31)%50);su.slotD.value[i].set(dir?dir.x:0,0,dir?dir.z:0,max(2,top))
   slots[i]={t,runs,no:++cast}
   // dust squeezed out all round its own footprint
   S=(seed*7919+13)>>>0;R();const hx=(wx1-wx0)/2,hz=(wz1-wz0)/2,cx=(wx0+wx1)/2,cz=(wz0+wz1)/2,N=min(16,6+floor((hx+hz)*.7)),big=min(2.4,.9+top*.05+(hx+hz)*.05)
   for(let j=0;j<N;j++){const a=(j+R()*.7)/N*2*PI,lx=cx+cos(a)*hx*.95,lz=cz+sin(a)*hz*.95,x=m[0]*lx+m[8]*lz+m[12],z=m[2]*lx+m[10]*lz+m[14];let ox=x-m[12],oz=z-m[14];const l=hypot(ox,oz)||1,d=RR(3,6.5)*k;ox/=l;oz/=l
    lobe(t+.03+R()*.3,x,gy+.4,z,ox*d,RR(.2,1),oz*d,RR(2.2,3.6),big*.45,big*RR(.95,1.5),.35,1.8,pick([TAN,TAN2,EARTH]))
    if(R()<.55)continue;const y=gy+RR(.15,.6)*min(top,14),f=RR(2.2,4.8)*sqrt(k),t1=t+R()*.25,q=big*RR(.8,1.35);for(let w=0;w<3;w++)lobe(t1+w*.05,x-ox,y,z-oz,ox*f*(1-w*.22)+(w?RR(-1,1)*q:0),RR(.3,1)+w*q*.55,oz*f*(1-w*.22)+(w?RR(-1,1)*q:0),RR(1.2,2),.4*q,q*(1-w*.2),1,4.5,pick([SOOT,SOOT2,SOOT3]),RR(.6,1),.8)}
   for(let j=0;j<5;j++)lobe(t+.3+R()*.5,m[12]+RR(-.4,.4)*hx,gy+top*RR(.3,.6),m[14]+RR(-.4,.4)*hz,RR(-2,2),RR(2,5),RR(-2,2),RR(1.8,2.6),.5*big,big*RR(1.1,1.7),1.3,2.5,pick([SOOT,SOOT2]),RR(.7,1.1),.9)
  },
  fire(x,y,z,k,age,dur,id){const burn=(1-sat((age-dur*.72)/(dur*.36)))*sat(age*2.5);smoulder(x,y,z,k,burn,id,age)},
  // every frame while it lasts: a burning, then smouldering wreck. age: seconds since it died
  wreck(p,k,age,id){if(age<=0)return;api.fire(p.x,p.y,p.z,k,age,30,id)},
  // every frame: a smoke screen of radius r, age seconds into its life
  smoke(p,r,age,life){
   if(age<0||age>=life)return;const u=age/.5,pop=u>=1?1:1-(1-u)**3*(1+1.2*u),out=sat((life-age)/min(3.5,life*.3)),n=min(30,floor(9+r*1.5)),id=p.x*.71+p.z*.37,L=[]
   for(let i=0;i<n;i++){const h=hash(id+i*1.31),h2=hash(id+i*2.17+4),q=sqrt((i+.5)/n),a=i*2.39996+id+age*.035*(h-.3),d=q*r*.86*pop,s=r*(.24+.13*h)*(1.12-.3*q)*pop*(.82+.05*sin(age*.8+i*2.1))*(.7+.3*out),x=p.x+cos(a)*d+WX*age*.12,z=p.z+sin(a)*d+WZ*age*.12,y=p.y+s*.45+(1-q*q)*r*.2*pop*(.5+h2)
    if(s>.05&&out*1.5>h*.45+.05)L.push([x*back.x+y*back.y+z*back.z,x,y,z,s,i])}
   L.sort((a,b)=>b[0]-a[0])
   for(const [,x,y,z,s,i] of L)veil.now(x,y,z,now-min(age,2),0,0,0,1e4,s/1.0,s,0,1,i%3?0xdcd1c4:0xcfc3b9,0,i*1.7+id%9,.72*sat(out*1.5-hash(id+i*1.31)*.45))
   flats.now(p.x-1.2,p.y+.1,p.z-1,now,r*1.12*pop,r*1.12*pop,0,1,0x3a2438,.34*out,0,0,0,0,0,0)},
  // dust kicked up by something moving: call it as often as you like, it leaves a puff every third of a second and lets it lie
  dust(p,age,seed,k=1,life=1.27){
   const l=seen.get(seed),gap=D>190?.6:.3;if(l!==undefined&&now>=l&&now-l<gap||full)return;seen.set(seed,now)
   const h=hash(seed+now*3.1),h2=hash(seed*1.7+now);lobes.add(p.x+(h-.5)*k,p.y+.1,p.z+(h2-.5)*k,now,WX*.5+(h-.5)*1.6*k,.3,WZ*.5+(h2-.5)*1.6*k,life*(.9+.5*h),.35*k,(1.1+.7*h2)*k,.35,3,h<.5?TAN2:0xe3c39c,0,h*40,0)},
  blob(p,sx,sz,opacity){if(opacity>.03)flats.now(p.x,p.y+.02,p.z,now,sx*1.15,sz*1.15,0,1,0x3a2a40,min(.5,opacity)*.75,0,0,0,0,0,0)},
  // a lasting scorch mark or crater
  scar(p,r,seed){
   // ground already scorched stays as it is: marks on marks would add up to a black hole
   for(let i=min(SCARS,scarN)-1;i>=0;i--){const o=burnt[i];if(o[2]>=r*.8&&hypot(o[0]-p.x,o[1]-p.z)<o[2]*.55)return}
   burnt[scarN%SCARS]=[p.x,p.z,r]
   const i=scarN++%SCARS,a=hash(seed*.37+1.1)*6.283,c=cos(a),s=sin(a),q=.82+.4*hash(seed*.71+3)
   for(let y=0,v=i*9;y<3;y++)for(let x=0;x<3;x++,v++){const u=(x-1)*1.15,w=(y-1)*1.15,lx=u*r*q,lz=w*r/q,X=p.x+lx*c-lz*s,Z=p.z+lx*s+lz*c;sp[v*3]=X;sp[v*3+1]=groundAt(X,Z)+.07;sp[v*3+2]=Z;sk[v*4]=u;sk[v*4+1]=w;sk[v*4+2]=abs(seed%97)+.37;sk[v*4+3]=1}
   spA.addUpdateRange(i*27,27);skA.addUpdateRange(i*36,36);spA.needsUpdate=skA.needsUpdate=true;gm.setDrawRange(0,min(SCARS,scarN)*24)},
  // how hard the camera should shake now, 0 to 1.2
  shake(){let v=0;for(let i=quakes.length-1;i>=0;i--){const q=quakes[i],a=now-q.t;if(a>q.len*4||a<-1){quakes.splice(i,1);continue}if(a>=0)v+=q.p*exp(-a/q.len*2.2)*sat(1.25-hypot(q.x-LX,q.z-LZ)/D)*min(1,150/D)}return min(1.2,v)},
  // a new battle: forget everything
  clear(){for(const p of [lobes,veil,chips,streaks,flats]){p.clear();p.buf.clearUpdateRanges()}slots.fill(null);burners.length=quakes.length=0;seen.clear();scarN=0;gm.setDrawRange(0,0);relist()},
  // draw calls this uses at most, shadows included: lobes 2, smoke screens 1, chips 2, streaks, flats and scars 3, falling buildings 2
  calls:10,
  get load(){return {lobes:lobes.m,veil:veil.m,chips:chips.m,streaks:streaks.m,flats:flats.m,falling:slots.filter(Boolean).length,tris:lobes.m*58+veil.m*56+chips.m*24+streaks.m*2+flats.m*2+gm.drawRange.count/3+g1.drawRange.count/3}}
 }
 // run the breaking-up code a few times now, so that the first real collapse finds it compiled
 {const g=new T.BoxGeometry(9,9,9).toNonIndexed(),b=new T.SphereGeometry(6,24,16).toNonIndexed(),m=new T.Matrix4();for(const q of [g,b])q.setAttribute('color',q.attributes.normal);for(let i=0;i<24;i++)api.shatter({geometry:i%2?g:b,matrix:m,t:0,dir:null,k:1,seed:i});api.clear();for(const a of AT)a.clearUpdateRanges();g.dispose();b.dispose()}
 api.tools={lobe,chip,streak,star,flat,sparks,fireball,skirt,pop,quake,seed:n=>{S=(n*7919+13)>>>0;R()}}
 return api
}
