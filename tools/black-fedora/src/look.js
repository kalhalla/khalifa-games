// How everything is painted: one lit surface with a few kinds of finish, the ground, and the film grade.
import * as T from 'three'
import {SUN} from './kit.js'
// finish of a vertex: 0 matt, 1 glass, 2 lamp, 3 to 3.9 leaf (the fraction is how far it sways), 4 chrome, 5 car paint, 6 a lit room, 7 flat paint without grime
export const LOOK={uT:{value:0},uSun:{value:SUN},uNoise:{value:null},uSub:{value:Array.from({length:7},()=>new T.Vector4(0,0,-1,0))},uRes:{value:new T.Vector2(1,1)}}
// a tile of noise: soft cloud, fine grain, cracks, blotches
{let s=77;const rn=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296},N=256,d=new Uint8Array(N*N*4),oct=n=>{const g=Float32Array.from({length:n*n},rn);return (x,y)=>{const u=x/N*n,v=y/N*n,i=Math.floor(u),j=Math.floor(v),f=u-i,h=v-j,F=f*f*(3-2*f),H=h*h*(3-2*h),q=(a,b)=>g[(b%n)*n+a%n];return (q(i,j)*(1-F)+q(i+1,j)*F)*(1-H)+(q(i,j+1)*(1-F)+q(i+1,j+1)*F)*H}}
 const a=oct(6),b=oct(14),c=oct(37),e=oct(5),f=oct(11),P=Array.from({length:26},()=>[rn()*N,rn()*N])
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let m=1e9,n=1e9;const wx=x+(b(x,y)-.5)*26,wy=y+(b(y,x)-.5)*26;for(const p of P){let dx=Math.abs(wx-p[0])%N,dy=Math.abs(wy-p[1])%N;dx=Math.min(dx,N-dx);dy=Math.min(dy,N-dy);const r=Math.hypot(dx,dy);if(r<m){n=m;m=r}else if(r<n)n=r}
  const k=(y*N+x)*4;d[k]=255*(a(x,y)*.55+b(x,y)*.3+c(x,y)*.15);d[k+1]=rn()*255;d[k+2]=255*Math.min(1,(n-m)/3.2);d[k+3]=255*(e(x,y)*.6+f(x,y)*.4)}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;LOOK.uNoise.value=t}
// film: shadows lean violet, lights lean warm, highlights roll off
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12);c*=mix(vec3(.90,.93,1.13),vec3(1.035,1.,.95),smoothstep(.03,.5,l));c=max(c,0.);c=pow(c,vec3(1.09))*1.07;return c*(1.+c*.10)/(1.+c*.30);}`)
const VH=`attribute float aK;varying float vK;varying vec3 vW,vWN;uniform float uT;
#ifdef SEE
uniform vec4 uSub[7];uniform vec2 uRes;
#endif
`,VB=`#include <begin_vertex>
 vK=aK;if(aK>3.02&&aK<3.95){vec3 o=vec3(0.);
 #ifdef USE_INSTANCING
 o=instanceMatrix[3].xyz;
 #endif
 
 #ifdef SEE
 if(position.y>1.6){vec4 cc=viewMatrix*vec4(o+vec3(0.,position.y>5.?6.5:3.2,0.),1.);float z=-cc.z,h=0.;cc=projectionMatrix*cc;vec2 n=cc.xy/cc.w*vec2(uRes.x/uRes.y,1.);for(int i=0;i<7;i++){vec4 q=uSub[i];if(q.z>0.&&z<q.z-.6)h=max(h,smoothstep(q.w*1.35,q.w*.95,length(n-q.xy)));}
 if(h>0.){float y0=position.y>5.?6.4:2.35;transformed=mix(transformed,vec3(position.x*.16,y0+(position.y-y0)*.16,position.z*.16),h);}}
 #endif
 float w=fract(aK),p=uT*1.25+o.x*.7+o.z*.31;transformed.x+=w*(sin(p)*.16+sin(p*2.3+position.y*2.)*.07);transformed.z+=w*(cos(p*.83+position.x)*.12+sin(uT*3.1+position.x*3.+position.z*2.)*.035);}
 vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
 #ifdef USE_INSTANCING
 wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
 #endif
 wq=modelMatrix*wq;vW=wq.xyz;vWN=mat3(modelMatrix)*wn;`
const SKY=`vec3 sky(vec3 r){float y=r.y;vec3 up=mix(vec3(.93,.55,.42),vec3(.33,.36,.68),smoothstep(0.,.75,y));vec3 dn=mix(vec3(.62,.36,.38),vec3(.20,.16,.27),smoothstep(0.,-.6,y));vec3 c=y>0.?up:dn;return c+vec3(1.,.72,.42)*pow(max(dot(r,uSun),0.),48.)*2.6;}\n`
export function surf({cut=false,see=false}={}){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:cut?T.DoubleSide:T.FrontSide}),u={uCut:{value:99}};m.userData.u=u;if(see)m.defines={SEE:1};if(cut)m.alphaToCoverage=true
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,LOOK,u);s.vertexShader=VH+s.vertexShader.replace('#include <begin_vertex>',VB)
  s.fragmentShader=`varying float vK;varying vec3 vW,vWN;uniform float uCut;uniform vec3 uSun;uniform sampler2D uNoise;uniform vec4 uSub[7];uniform vec2 uRes;\n`+SKY+s.fragmentShader
   .replace('void main() {',`void main() {
   ${cut?'float cutA=uCut>90.?1.:clamp((uCut-vW.y)/max(fwidth(vW.y),.0005)+.5,0.,1.);if(cutA<=.01)discard;':''}
`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   float K=floor(vK+.02);vec3 nz=texture2D(uNoise,vW.xz*.11+vW.y*vec2(.13,.17)).rga;
   if(K<.5){diffuseColor.rgb*=(.90+.20*nz.x)*(.985+.03*nz.y);diffuseColor.rgb*=mix(vec3(.66,.62,.74),vec3(1.),smoothstep(-.05,.85,vW.y+abs(vWN.y)*.5));}
   else if(K==5.)diffuseColor.rgb*=mix(vec3(.60,.56,.68),vec3(1.),smoothstep(.15,.7,vW.y));`)
   .replace('#include <opaque_fragment>',`vec3 N=normalize(vWN),E=normalize(vW-cameraPosition);if(!gl_FrontFacing)N=-N;vec3 Rf=reflect(E,N);float fr=pow(1.-clamp(dot(-E,N),0.,1.),4.);
   if(K==1.){float pane=fract(sin(dot(floor(vW.zy*vec2(.8,.33)+.01),vec2(12.99,78.2)))*43758.5);vec3 g=sky(normalize(Rf+vec3(pane-.5,(pane-.5)*.6,0.)*.12));float sh=smoothstep(.47,.5,fract((vW.y*1.1+vW.z+vW.x)*.21+pane*.35))*smoothstep(.70,.66,fract((vW.y*1.1+vW.z+vW.x)*.21+pane*.35));
    float w=step(1.05,diffuseColor.r+diffuseColor.g*.25);outgoingLight=mix(mix(outgoingLight*.42,g,.38+.5*fr)+sh*vec3(.075,.06,.07),diffuseColor.rgb*(.80+.25*pane)+g*.08,w);}
   else if(K==2.)outgoingLight=diffuseColor.rgb*(.86+.14*clamp(dot(-E,N),0.,1.));
   else if(K==3.)outgoingLight+=diffuseColor.rgb*vec3(.42,.36,.10)*(.35+.65*pow(max(dot(E,uSun),0.),2.))+diffuseColor.rgb*.06;
   else if(K==4.)outgoingLight=mix(outgoingLight*.45,sky(Rf)*1.15,.72+.25*fr);
   else if(K==5.){outgoingLight=mix(outgoingLight,sky(Rf),.10+.55*fr);outgoingLight+=vec3(1.,.82,.6)*pow(max(dot(Rf,uSun),0.),90.)*1.6;}
   else if(K==6.){float fl=step(vW.y,.08);outgoingLight=outgoingLight*.34+diffuseColor.rgb*mix(vec3(.66,.52,.46),vec3(.40,.31,.36),fl)*(.86+.28*nz.x);outgoingLight*=mix(.70+.30*smoothstep(.0,.45,vW.y),1.,fl);}
   ${cut?`if(!gl_FrontFacing&&uCut<90.)outgoingLight=vec3(.105,.075,.135);`:''}
   #include <opaque_fragment>
   ${cut?'gl_FragColor.a=cutA;':''}`)}
 m.customProgramCacheKey=()=>'surf'+cut+see;return m}
// rim light so a black suit still has an edge against a shadow
export function rim(m,k=.55){m.onBeforeCompile=s=>{Object.assign(s.uniforms,LOOK);s.vertexShader='varying vec3 vWN,vW;\n'+s.vertexShader.replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\nvWN=mat3(modelMatrix)*objectNormal;').replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader='varying vec3 vWN,vW;uniform vec3 uSun;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 N=normalize(vWN),E=normalize(vW-cameraPosition);float f=pow(1.-clamp(dot(-E,N),0.,1.),3.4);outgoingLight+=mix(vec3(.34,.36,.78),vec3(1.,.66,.42),clamp(dot(N,uSun)*.9+.15,0.,1.))*f*${k.toFixed(2)};}
 #include <opaque_fragment>`)};m.customProgramCacheKey=()=>'rim'+k;return m}
// --- the ground: road, kerb, paving, the square, the forecourt. Drawn from where you are, so it stays sharp at any distance
export function groundMat(){
 const m=new T.MeshLambertMaterial({color:0xffffff});m.onBeforeCompile=s=>{Object.assign(s.uniforms,LOOK);s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;')
 s.fragmentShader=`varying vec3 vW;uniform sampler2D uNoise;
 float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float ln(float d,float w,float f){return 1.-smoothstep(w-f,w+f,abs(d));}
 float inn(float d,float f){return smoothstep(-f,f,d);}
 float box(vec2 p,vec2 c,vec2 h,float f){vec2 d=h-abs(p-c);return inn(min(d.x,d.y),f);}
 vec3 ground(vec2 p){vec2 dx=fwidth(p);float f=max(dx.x,dx.y)*.75+.002;vec4 n=texture2D(uNoise,p*.045),g=texture2D(uNoise,p*.31),q=texture2D(uNoise,p*.013+.3),n9=texture2D(uNoise,p*.09+.6),n2=texture2D(uNoise,p*.021+.17);vec2 w0=p;bool B=p.x<-22.;if(B)p.x+=44.;float ax=abs(p.x),sz=abs(p.y+88.);
  // paving slabs, each a touch different, laid across the walk
  vec2 sl=p/vec2(1.55,1.72);float row=floor(sl.y);sl.x+=mod(row,2.)*.5;vec2 id=floor(sl),fs=fract(sl);float hs=h1(id);vec3 pave=mix(vec3(.720,.615,.530),vec3(.830,.730,.620),hs*.75+n.r*.35);pave*=.93+.13*g.g;pave=mix(pave,pave*vec3(.80,.90,.96),step(.93,h1(id+7.)));
  float jw=.016,jx=min(fs.x,1.-fs.x)*1.55,jy=min(fs.y,1.-fs.y)*1.72;float jo=max(1.-inn(jx-jw,f),1.-inn(jy-jw,f));pave*=1.-.34*jo*clamp(.03/f,0.,1.);pave*=1.-.16*smoothstep(.45,.75,n.a);
  // asphalt: grain, wheel tracks, patches, cracks
  vec3 tar=mix(vec3(.205,.170,.235),vec3(.275,.228,.300),n.r);tar*=.84+.32*g.g*clamp(.05/f,.0,1.)+.16*(1.-clamp(.05/f,0.,1.));bool main_=ax<4.8;float lane=main_?ax:sz;float tr=exp(-pow((lane-1.35)*2.1,2.))+exp(-pow((lane-3.35)*2.1,2.));tar*=1.-.13*tr*(.5+n.r);tar*=1.+.10*exp(-pow((lane-2.35)*1.9,2.));
  vec2 pc=p/vec2(4.1,7.3);vec2 pi=floor(pc);float ph=h1(pi+3.);vec2 pf=(fract(pc)-.5)*vec2(4.1,7.3);if(ph>.72){float b=box(pf,vec2(h1(pi)-.5,0.),vec2(.7+.7*h1(pi+1.),1.+1.6*h1(pi+2.)),f);float e=b*(1.-box(pf,vec2(h1(pi)-.5,0.),vec2(.63+.7*h1(pi+1.),.93+1.6*h1(pi+2.)),f));tar=mix(tar,tar*.80,b);tar=mix(tar,tar*.62,e*.8);}
  float ck=(1.-smoothstep(.0,.55,n2.b))*smoothstep(.46,.62,q.r);tar*=1.-.16*ck*clamp(.04/f,0.,1.);tar*=1.-.25*smoothstep(.62,.8,n9.a)*smoothstep(.55,.2,abs(lane-2.35));
  // road paint, worn
  float wear=smoothstep(.20,.52,g.r*.6+n.a*.55+g.g*.12);vec3 white=vec3(.83,.74,.64);float cross_=step(sz,8.6)*step(ax,4.8);float pt=0.;
  if(p.y<-99.||p.y>-77.||ax>8.)if(ax<4.8&&sz>8.6&&(B||!(p.y>-125.5&&p.y<-96.))){float d=mod(p.y,6.)-3.;pt=ln(p.x,.09,f)*inn(1.35-abs(d),f);pt=max(pt,ln(ax-4.42,.05,f));}
  if(sz<4.8&&ax>9.6){float d=mod(w0.x,6.)-3.;pt=ln(p.y+88.,.09,f)*inn(1.35-abs(d),f);pt=max(pt,ln(sz-4.42,.05,f));}
  {float z=sz-6.55;float b=inn(1.3-abs(z),f)*inn(4.35-ax,f)*inn(.36-abs(mod(p.x+.625,1.25)-.625),f);pt=max(pt,b);float x=ax-7.;b=inn(1.3-abs(x),f)*inn(4.35-sz,f)*inn(.36-abs(mod(p.y+88.+.625,1.25)-.625),f);pt=max(pt,b);}
  pt=max(pt,ln(sz-8.45,.17,f)*step(ax,4.5)*step(p.x*sign(-(p.y+88.)),0.)*step(-95.,p.y));pt=max(pt,ln(ax-8.95,.17,f)*step(sz,4.5)*step(0.,(p.y+88.)*sign(p.x)));
  tar=mix(tar,white*(.88+.2*g.g),pt*mix(.45,.96,wear));
  // covers
  {vec2 c=vec2(1.9*sign(p.x+.01),floor(p.y/23.)*23.+9.);float r=length(p-c);if(r<.6&&sz>9.){float k=inn(.43-r,f);tar=mix(tar,vec3(.25,.20,.24)*(.8+.5*step(.5,fract(r*9.)))*(.85+.3*g.r),k);tar*=1.-.5*ln(r-.45,.03,f);}}
  // which surface
  float side=step(8.6,ax);bool road=ax<4.8||(sz<4.8);vec3 c;
  bool sq=!B&&ax<8.6&&p.y<-96.6&&p.y>-124.6;
  if(road&&!sq)c=tar;else c=pave;
  float kd=ax<8.6&&sz>4.8?ax-4.8:(ax>=8.6?sz-4.8:ax-4.8);if(sz<4.8)kd=-min(4.8-sz,99.);if(ax<4.8&&sz>=4.8)kd=ax-4.8;if(ax<4.8&&sz<4.8)kd=-9.;
  {vec2 cr=vec2(ax-4.8,sz-4.8);if(cr.x>0.&&cr.y>0.)kd=min(cr.x,cr.y);if(cr.x>0.&&cr.y>0.&&ax<8.6)kd=min(cr.x,cr.y);}
  if(!sq){float al=ax<8.6&&sz>4.8&&abs(ax-4.8)<abs(sz-4.8)?p.y:p.x;float kb=inn(kd,f)*inn(.20-kd,f);float jn=ln(mod(al,1.2)-.6,.012,f);c=mix(c,vec3(.93,.80,.68)*(.9+.16*n.r)*(1.-.35*jn),kb);c*=1.-.55*exp(-max(0.,-kd)*4.2)*step(kd,0.);c=mix(c,c*.72,ln(kd-.215,.018,f));}
  // the square: terrazzo with a big inlaid star and rolling bands
  if(sq){vec2 o=p-vec2(0.,-110.4);float r=length(o),an=atan(o.x,o.y);vec3 cream=vec3(.830,.735,.600),rose=vec3(.760,.330,.225),teal=vec3(.120,.410,.420),mus=vec3(.880,.560,.140);
   float wv=sin(p.y*.92+sin(p.x*.62)*1.35);vec3 t=mix(cream,mix(cream,vec3(.780,.590,.430),.85),inn(wv-.15,fwidth(wv)+.004));
   float ray=abs(fract(an/6.28318*16.)-.5)*2.;float spike=r/7.4;float st=inn((1.-ray)*1.12-spike,.03+f*.4);float st2=inn((1.-abs(fract(an/6.28318*16.+.5)-.5)*2.)*.86-r/7.4,.03+f*.4);
   float disc=inn(7.75-r,f);t=mix(t,cream*1.03,disc);t=mix(t,vec3(.560,.470,.560),st2*disc*.55);t=mix(t,vec3(.800,.520,.390),st*disc*.52);t=mix(t,mus,inn(1.15-r,f));t=mix(t,cream,inn(.72-r,f));t=mix(t,vec3(.42,.30,.36),max(ln(r-7.75,.07,f),max(ln(r-1.15,.03,f),ln(r-8.15,.03,f))));
   vec2 gr=abs(fract(p/2.4)-.5)*2.4;float br=max(1.-inn(1.2-gr.x-.012,f),1.-inn(1.2-gr.y-.012,f))*.0;float chip=g.g;t*=.93+.15*step(.80,chip)*clamp(.03/f,0.,1.)-.10*step(chip,.10)*clamp(.03/f,0.,1.);t*=.93+.13*n.r;t*=1.-.14*smoothstep(.5,.8,n.a);
   float ed=min(min(p.y+124.6,-96.6-p.y),8.6-ax);t=mix(t,vec3(.36,.27,.36),ln(ed-.35,.10,f));t=mix(t,cream*.94,inn(.24-ed,f));c=t;}
  // forecourt
  {vec2 p=w0;float k=box(p,vec2(-16.5,-130.),vec2(8.1,11.),f);if(k>0.){vec3 a=vec3(.690,.560,.500)*(.9+.2*n.r);vec2 b=abs(fract(p/3.6)-.5)*3.6;a*=1.-.3*max(1.-inn(1.8-b.x-.02,f),1.-inn(1.8-b.y-.02,f));a*=1.-.30*smoothstep(.55,.85,texture2D(uNoise,p*.07).a);a=mix(a,vec3(.86,.60,.24)*(.7+.5*wear),box(p,vec2(-14.8,-126.5),vec2(3.1,.95),f)-box(p,vec2(-14.8,-126.5),vec2(2.98,.83),f)+box(p,vec2(-14.8,-133.5),vec2(3.1,.95),f)-box(p,vec2(-14.8,-133.5),vec2(2.98,.83),f));c=mix(c,a,k);}}
  // grime where walls and kerbs meet the floor
  float wall=ax-8.6;if(sz>8.2)c*=1.-.38*smoothstep(-1.1,0.,wall);return c;}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=ground(vW.xz);')}
 m.customProgramCacheKey=()=>'ground';return m}
