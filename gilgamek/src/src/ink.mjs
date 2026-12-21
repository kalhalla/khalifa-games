import * as T from 'three'
const noise=`
 float hash(vec2 p){vec3 u=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));u+=dot(u,u.yzx+19.19);return fract((u.x+u.y)*u.z);}
 float noise(vec2 st){vec2 p=floor(st),f=fract(st);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);}
`
const vert=`
 varying vec3 P,N,C,V,L;
 varying float flashI;
 uniform mat4 toLight;
 #ifdef USE_INSTANCING
 attribute vec4 tone;
 #endif
 void main(){
 vec3 lin=max(color.rgb,vec3(0.));
 #ifdef USE_INSTANCING
 mat4 mm=modelMatrix*instanceMatrix;
 // livery: repaint only the ochre armour, as the prototype did per vertex
 if(tone.r>0.&&lin.r>.28&&lin.r>lin.b*1.34&&lin.g>.14*lin.r)lin=lin.r*tone.rgb;
 flashI=tone.a;
 #else
 mat4 mm=modelMatrix;
 flashI=0.;
 #endif
 vec4 wp=mm*vec4(position,1.);
 P=wp.xyz;N=mat3(mm)*normal;
 C=pow(lin,vec3(.45454545));
 V=position;
 L=(toLight*wp).xyz*.5+.5;
 gl_Position=projectionMatrix*viewMatrix*wp;
 }`
const frag=`
 uniform vec3 sun;
 uniform sampler2D depthMap;
 uniform float hit;
 uniform float studio;
 uniform vec2 haze;
 uniform float span;
 varying vec3 P,N,C,V,L;
 varying float flashI;
 ${noise}
 float shade(vec2 offset,float bias){
 return step(texture2D(depthMap,L.xy+offset/1536.).x+bias*span,L.z);
 }
 void main(){
 vec3 n=normalize(N),v=cameraPosition-P;
 float dist=length(v);
 v=normalize(v);
 float light=dot(sun,n);
 float occ=0.;
 if(max(abs(L.x-.5),abs(L.y-.5))<.498){
 float b=.00027+.00118*(1.-max(0.,light));
 occ=.25*(shade(vec2(-.45,-.45),b)+shade(vec2(.45,.45),b)+shade(vec2(.45,-.45),b)+shade(vec2(-.45,.45),b));
 }
 vec3 tint=C;
 float stamp=.363;
 #if TYPE==1
 vec2 grid=P.xz+vec2(P.y*.56,0.);
 float broad=noise(grid*vec2(.16,.09));
 float wind=noise(grid*vec2(.47,1.8)+broad*2.)-.5;
 float speck=noise(grid*vec2(3.2,11.1));
 float ripple=smoothstep(.52,.565,wind+.159*speck)*.079;
 float factor=broad*.18+wind*.109+speck*.035+ripple-.092;
 tint=(C+vec3(factor,factor*.82,factor*.52))*vec3(1.03,.961,.876);
 tint+=vec3(.06,.046,.031)*smoothstep(.65,.81,broad);
 tint=mix(tint,tint*vec3(.61,.43,.57),occ*.94);
 tint*=vec3(.94,.86,.877)+light*vec3(.169,.238,.29);
 stamp=.341;
 #elif TYPE==2
 float band=noise(P.xz*.23+P.y*.214)*.063+sin(P.y*4.7+P.z*.133+P.x*.112)*.013;
 tint=C*(.783+.285*light)+vec3(.093,.037,.055)+band;
 tint=mix(tint,vec3(.288,.151,.197),.31*(1.-smoothstep(-.15,.212,light)));
 stamp=.31+dot(n,vec3(.103,-.057,.123));
 #else
 float level=.51+.115*light+.28*smoothstep(.024,.091,light)+.126*smoothstep(.624,.677,light);
 level*=1.-occ*.342;
 vec3 ink=vec3(.116,.085,.154);
 tint=C*mix(vec3(.882,.805,.984),vec3(1.119,1.05,.953),level)*level+ink*vec3(.87,.77,1.07)*(1.-level);
 float shin=dot(normalize(v+sun),n);
 float facing=dot(n,v);
 float edge=smoothstep(.56,.927,1.-abs(facing));
 tint+=vec3(.975,.895,.772)*(.153*step(.966,shin)+edge*.203*max(.0,light+.26))*(1.-occ);
 tint+=vec3(.072,.058,.043)*step(.865,shin);
 if(C.b>.884&&C.g>.819&&C.r<.75)tint=vec3(.536,1.,1.);
 float hatch=step(.71,fract((gl_FragCoord.x+.64*gl_FragCoord.y)*.219));
 tint*=1.-hatch*.087*(1.-smoothstep(.25,.59,level));
 tint=mix(tint,vec3(1.,.89,.692),max(hit,flashI));
 stamp=.51+.437*dot(n,normalize(vec3(.52,.83,-.328)));
 #endif
 float hz=1.-exp(-max(0.,dist-haze.x)*haze.y);
 #if TYPE==0
 hz*=.66;
 #endif
 tint=mix(tint,mix(vec3(1.,.73,.536),vec3(1.,.82,.627),smoothstep(2.,23.,P.y)),hz*(1.-studio));
 gl_FragColor=vec4(tint,stamp);
 }`
export function ink(renderer,world,camera){
 const lightDir=new T.Vector3(.56,.83,.41).normalize(),lightcam=new T.OrthographicCamera(-36,36,36,-36,.5,101)
 const shadow=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
 const pass=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1)})
 const depth=new T.MeshBasicMaterial()
 lightcam.layers.set(1)
 const matrix=new T.Matrix4()
 let studio={value:0},env={haze:{value:new T.Vector2(12,.0098)},span:{value:1},clip:{value:new T.Vector2(.28,370)},fade:{value:new T.Vector2(20,82)},dof:{value:new T.Vector2(100,0)}}
 function paint(type=0){
 return new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,vertexColors:true,defines:{TYPE:type},uniforms:{
 sun:{value:lightDir},toLight:{value:matrix},depthMap:{value:shadow.depthTexture},hit:{value:0},studio,haze:env.haze,span:env.span}})}
 let sand=paint(1),rock=paint(2)
 let sky=new T.Mesh(new T.SphereGeometry(264,40,22),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{studio},vertexShader:`
 varying vec3 D;
 void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+D,1.);}
 `,fragmentShader:`
 varying vec3 D;
 uniform float studio;
 ${noise}
 void main(){
 vec3 v=normalize(D);
 float h=max(v.y,0.);
 vec3 col=mix(vec3(1.,.791,.615),vec3(.945,.577,.413),smoothstep(.032,.34,h));
 col=mix(col,vec3(.24,.296,.419),smoothstep(.18,.689,h));
 vec2 uv=v.xz/(.073+h);
 float wisps=noise(uv*vec2(.73,3.4))+noise(uv*vec2(1.,9.6))*.51+noise(uv*vec2(1.3,19.))*.168;
 col+=vec3(.087,.081,.079)*smoothstep(.82,1.43,wisps);
 vec3 l=normalize(vec3(.715,.26,.69));
 float a=distance(v,l);
 col+=vec3(.22,.228,.194)*exp(-a*4.2)+vec3(.04,.243,.323)*(1.-smoothstep(.087,.09,a));
 vec3 moon=normalize(vec3(-.87,.294,-.446));vec3 w=(v-moon)/.047;
 float m=dot(w,w);if(m<1.){
 float crater=noise(w.xy*7.+w.z*.3)+.33*noise(w.xz*16.);
 vec3 nn=normalize(w-moon*sqrt(1.-m));float k=dot(nn,normalize(vec3(.87,.32,.17)));
 col=mix(vec3(.777,.387,.243),vec3(1.,.827,.596),smoothstep(.01,.07,k+crater*.067))*(.92+.125*crater);}
 if(studio>.5)col=mix(vec3(.98,.939,.838),vec3(.785,.736,.658),smoothstep(-.32,.49,v.y));
 gl_FragColor=vec4(col,.342);
 }`}))
 sky.frustumCulled=false;sky.renderOrder=-3;world.add(sky)
 let screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),pix=new T.Vector2()
 let post=new T.ShaderMaterial({uniforms:{image:{value:pass.texture},depthTex:{value:pass.depthTexture},pixel:{value:pix},studio,clip:env.clip,fade:env.fade,dof:env.dof},depthTest:false,depthWrite:false,vertexShader:`
 varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,fragmentShader:`
 varying vec2 st;uniform sampler2D image,depthTex;
 uniform vec2 pixel,clip,fade,dof;uniform float studio;
 float dep(vec2 uv){return clip.x*clip.y/(clip.y-texture2D(depthTex,uv).r*(clip.y-clip.x));}
 // lens blur radius as a share of screen height: dof.x is the focus distance, dof.y the strength (0 is off)
 float coc(float z){return min(abs(z-dof.x)/dof.x*dof.y,.016);}
 float edge(vec2 uv,float z,vec4 rgb){
 float dz=abs(dep(uv)-z)/z;
 vec4 b=texture2D(image,uv);
 return max(smoothstep(.012,.041,dz),smoothstep(.109,.28,abs(rgb.a-b.a))*.873+smoothstep(.32,.68,length(rgb.rgb-b.rgb))*.42);
 }
 void main(){
 vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
 float z=dep(st);
 vec4 a=texture2D(image,st),b=texture2D(image,st+x),c=texture2D(image,st+y),d=texture2D(image,st-x),e=texture2D(image,st-y);
 float ink=max(max(edge(st-x,z,a),edge(st+y,z,a)),max(edge(st+x,z,a),edge(st-y,z,a)));
 float f=1.-smoothstep(fade.x,fade.y,z)*.95;
 float ff=clamp(ink,0.,1.)*f;
 vec3 rgb=(a.rgb*5.+b.rgb+c.rgb+d.rgb+e.rgb)/9.;
 if(dof.y>0.){
 // shallow depth of field: gather along a spiral; near things spread over what is behind them
 float c0=coc(z),R=max(c0,.006);vec3 acc=rgb;float ws=1.;vec2 asp=vec2(pixel.x/pixel.y,1.);
 for(int i=0;i<14;i++){float fi=float(i),r=sqrt((fi+.5)/14.),an=fi*2.39996;vec2 o=vec2(cos(an),sin(an))*r*R*asp;
 float zi=dep(st+o),ci=coc(zi),w=smoothstep(r*R*.6,r*R,zi<z?ci:min(ci,c0));acc+=texture2D(image,st+o).rgb*w;ws+=w;}
 rgb=acc/ws;ff*=1.-smoothstep(.0015,.006,c0);}
 float fire=smoothstep(.97,1.,a.r)*smoothstep(.489,.872,a.g)*(1.-smoothstep(.48,.74,a.b));
 rgb=mix(rgb,vec3(.081,.061,.115),ff*.659*(1.-.47*fire));
 rgb+=vec3(.052,.021,.008)*fire;
 vec2 uv=st-.5;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 rgb=(rgb-.49)*1.044+.49;
 rgb*=1.-dot(uv,uv)*(.237-.137*studio);
 gl_FragColor=vec4(rgb+grain*.031,1.);
 }`})
 screen.add(new T.Mesh(new T.PlaneGeometry(2,2),post))
 function size(w,h){
 pass.setSize(w,h);pix.set(1/w,1/h)
 }
 let spanNow=36
 function frame(pt,lab=false,span=36){
 studio.value=lab?1:0
 if(span!==spanNow){spanNow=span;lightcam.left=lightcam.bottom=-span;lightcam.right=lightcam.top=span;lightcam.far=span*2.8;lightcam.updateProjectionMatrix();env.span.value=span/36}
 lightcam.position.copy(pt).addScaledVector(lightDir,span*1.417);lightcam.lookAt(pt);lightcam.updateMatrixWorld()
 matrix.multiplyMatrices(lightcam.projectionMatrix,lightcam.matrixWorldInverse)
 world.overrideMaterial=depth;renderer.setRenderTarget(shadow);renderer.render(world,lightcam);world.overrideMaterial=null
 renderer.setRenderTarget(pass);renderer.render(world,camera)
 renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
 return {sand,rock,paint,frame,size,env}
}
