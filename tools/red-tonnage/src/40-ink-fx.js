var { sin: sin3, cos: cos3, PI: PI3, abs: abs2, max: max4, min: min4 } = Math,
  TAU = 2 * PI3,
  rng = 10288,
  r = () => (rng = (Math.imul(1664525, rng) + 1013904223) >>> 0) / 4294967296;
function buffer(p, c, i) {
  let g = new BufferGeometry();
  return (
    g.setAttribute('position', new Float32BufferAttribute(p, 3)),
    g.setAttribute('color', new Float32BufferAttribute(c, 3)),
    i && g.setIndex(i),
    g.computeVertexNormals(),
    g
  );
}
function slab(rings, X, Z, col, n = 12) {
  let p = [],
    c = [],
    f2 = [],
    j = 0,
    angles = [],
    rad = [];
  for (let i = 0; i < n; i++) {
    let a = (TAU * (i + 0.48 * r())) / n;
    (angles.push([cos3(a), sin3(a)]), rad.push(0.79 + 0.37 * r()));
  }
  for (let [y, w, d, shade, off = 0] of rings) {
    for (let i = 0; i < n; i++) {
      let [u, v] = angles[i],
        a = rad[i],
        b = col.clone().multiplyScalar(shade * (0.9 + r() * 0.19));
      (p.push(X + u * w * a + off, y + w * (0.052 * u + 0.021 * v) + 0.07 * r(), Z + v * d * a), c.push(b.r, b.g, b.b));
      let k = i + j,
        h = ((i + 1) % n) + j;
      j && f2.push(k - n, k, h, h, h - n, k - n);
    }
    j += n;
  }
  for (let i = 1; i < n - 1; i++) f2.push(j - n, j - n + i + 1, j - n + i);
  return buffer(p, c, f2).toNonIndexed();
}
var noise = `
 float hash(vec2 p){vec3 u=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));u+=dot(u,u.yzx+19.19);return fract((u.x+u.y)*u.z);}
 float noise(vec2 st){vec2 p=floor(st),f=fract(st);f=f*f*(3.-2.*f);
 return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);}
`,
  vert = `
 varying vec3 P,N,C,V,L;
 varying float flashI;
 uniform mat4 toLight;
 #ifdef USE_INSTANCING
 attribute vec4 tone;
 #endif
 #ifdef USE_SKINNING
 // rigid parts posed by bones already in world space; uTone tints the whole machine and flashes it when hit
 uniform highp sampler2D boneTexture;
 uniform vec4 uTone;
 mat4 bone(float i){int s=textureSize(boneTexture,0).x,j=int(i)*4,x=j%s,y=j/s;
 return mat4(texelFetch(boneTexture,ivec2(x,y),0),texelFetch(boneTexture,ivec2(x+1,y),0),texelFetch(boneTexture,ivec2(x+2,y),0),texelFetch(boneTexture,ivec2(x+3,y),0));}
 #endif
 #if TYPE==3
 attribute vec4 flow;
 varying vec4 W;
 #endif
 //HEAD
 void main(){
 vec3 lin=max(color.rgb,vec3(0.)),pos=position,nor=normal;
 #ifdef USE_INSTANCING
 mat4 mm=modelMatrix*instanceMatrix;
 // livery: repaint only the ochre armour, as the prototype did per vertex
 if(tone.r>0.&&lin.r>.28&&lin.r>lin.b*1.34&&lin.g>.14*lin.r&&lin.g<.62*lin.r)lin=lin.r*tone.rgb;
 flashI=tone.a;
 #elif defined(USE_SKINNING)
 mat4 mm=bone(skinIndex.x);lin*=uTone.rgb;flashI=uTone.a;
 #else
 mat4 mm=modelMatrix;
 flashI=0.;
 #endif
 //BODY
 vec4 wp=mm*vec4(pos,1.);
 P=wp.xyz;N=mat3(mm)*nor;
 C=pow(lin,vec3(.45454545));
 V=position;
 #if TYPE==3
 W=flow;
 #endif
 L=(toLight*wp).xyz*.5+.5;
 gl_Position=projectionMatrix*viewMatrix*wp;
 }`,
  frag = `
 uniform vec3 sun;
 uniform sampler2D depthMap;
 uniform float hit;
 uniform float studio;
 uniform vec2 haze;
 uniform float span;
 uniform sampler2D fogMap;uniform vec4 fogArea;uniform vec2 storm;
 varying vec3 P,N,C,V,L;
 varying float flashI;
 ${noise}
 #if TYPE==3
 varying vec4 W;
 // the ground reads its noise from a small texture: a dozen layers a pixel is too much to compute on a weak GPU
 uniform sampler2D noiseMap,paintMap;uniform vec4 paintArea;
 float nz(vec2 p){vec2 i=floor(p),f=p-i;return texture2D(noiseMap,(i+f*f*(3.-2.*f)+.5)/256.,-1.).r;}
 // the same with the level of detail given, for use inside a branch: lf is log2 of how many noise cells there are to a metre
 float lodBase;float nl(vec2 p,float lf){vec2 i=floor(p),f=p-i;return textureLod(noiseMap,(i+f*f*(3.-2.*f)+.5)/256.,max(0.,lodBase+lf)).r;}
 #endif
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
 #elif TYPE==3
 // cliffs out of sand. W.xy keeps its value down a cliff face, so noise read from it runs in streaks from top to foot
 float steep=smoothstep(.93,.62,n.y),rise=C.r*C.r;
 vec2 q=W.xy;
 float g1=.5,g2=.5,g3=.5,groove=.5;
 bool cliff=steep>.004||W.w>.004||rise>.2;
 lodBase=log2(max(.0001,dist*.0019));
 if(cliff){g1=nl(q*1.7,.8);g2=nl(q*4.6+9.,2.2);g3=nl(q*11.+3.,3.5);float bold=.45+.9*nl(q*.21+70.,0.);groove=.5+(g1*.3+g2*.4+g3*.3-.5)*(.7+bold*.75);}
 float speck=nz(P.xz*5.3),broad=nz(P.xz*.11+3.),mid=nz(P.xz*.6);
 // sand: cream, with drifts, fine wind lines and pale fans spreading from the cliffs
 float wind=nz(P.xz*vec2(.5,2.1)+broad*3.);
 vec3 sand=mix(vec3(.84,.585,.41),vec3(.955,.76,.575),smoothstep(.1,.95,broad*.75+wind*.25));
 sand+=vec3(.05,.045,.035)*(speck-.5);
 // wind ripples: long crests across the wind, gentle windward slope, sharp shaded lee, in patches with bare ground between
 float nearK=1.-smoothstep(130.,300.,dist),warp=nz(P.xz*.13+31.)*3.1+nz(P.xz*.5+7.)*.55,ph=fract(dot(P.xz,vec2(.36,.93))*.5+warp),rip=smoothstep(0.,.7,ph)-smoothstep(.7,.88,ph)*1.7+smoothstep(.88,1.,ph)*.7;
 float field=smoothstep(.47,.74,nz(P.xz*.05+13.))*(.55+.45*mid);sand*=1.+(rip-.34)*.15*field*nearK;
 // grit: dark pebbles where the wind has scoured
 float grit=smoothstep(.8,.9,nz(P.xz*3.1+50.))*smoothstep(.6,.42,nz(P.xz*.05+13.));sand=mix(sand,vec3(.56,.31,.21),grit*.55*nearK);
 sand=mix(sand,vec3(.79,.49,.33),smoothstep(.62,.8,mid)*.28*(1.-smoothstep(.0,.3,W.z)));
 vec3 rockc=sand,cap=sand;
 if(cliff){
 // rock: flat-lying beds of different hardness. Hard ones stand proud and catch the light, soft ones are cut back and dark
 float far=smoothstep(120.,330.,dist);
 float lie=P.y*.92+(nz(P.xz*.07+5.)-.5)*1.5+(nz(P.xz*.31+2.)-.5)*.35,bed=floor(lie),bf=lie-bed,hard=hash(vec2(bed*1.7,3.1)),thick=hash(vec2(bed*2.9,8.4));
 vec2 an=abs(n.xz)/(abs(n.x)+abs(n.z)+1e-3);float side=nl(P.zy*vec2(.55,1.3)+4.,0.)*an.x+nl(P.xy*vec2(.55,1.3)+9.,0.)*an.y,chip=nl(P.zy*vec2(2.1,3.2),1.2)*an.x+nl(P.xy*vec2(2.1,3.2),1.2)*an.y;
 rockc=mix(vec3(.55,.25,.135),vec3(.80,.43,.22),hard);rockc=mix(rockc,vec3(.90,.62,.39),step(.72,thick)*.75);
 rockc*=.88+.2*side+.12*(chip-.5)*(1.-far);
 float lip=smoothstep(.80,.93,bf+(side-.5)*.12),under=1.-smoothstep(.0,.17,bf+(side-.5)*.1);
 rockc=mix(rockc,rockc*1.22+vec3(.05,.035,.02),lip*(.35+.65*hard));rockc*=1.-under*(.34+.2*hard)*(1.-far*.45);
 // a joint here and there runs down through the beds
 float joint=smoothstep(.045,.0,abs(nl(W.xy*.42+17.,-1.)-.5))*step(.35,hard);rockc*=1.-joint*.3*(1.-far);
 float dust=lip*smoothstep(.5,.75,g1);rockc=mix(rockc,vec3(.95,.76,.55),dust*.45);
 groove=.5+(side-.5)*.5+(lip-under)*.22;
 // flat tops: tan, broken and cracked
 cap=mix(vec3(.72,.52,.39),vec3(.89,.73,.59),mid*.6+speck*.4);
 cap*=1.-.2*smoothstep(.05,.0,abs(nl(P.xz*1.15+7.,.2)-.5))*W.w*smoothstep(.3,.6,g3+.2);cap*=.9+.2*g2;
 }
 vec3 flat_=mix(sand,cap,max(W.w,smoothstep(.25,.6,rise)));
 // roads, yards and pads painted over the sand (paintArea: field half length and half width with margin, 1 if there is a picture)
 vec2 pu=vec2(-P.z/paintArea.x,-P.x/paintArea.y)*.5+.5;
 if(paintArea.z>.5&&abs(pu.x-.5)<.499&&abs(pu.y-.5)<.499){vec4 pc=texture2D(paintMap,pu,-.6);pc*=1.-max(steep,smoothstep(.05,.2,W.z));flat_=flat_*(1.-pc.a)+pc.rgb*(.94+.12*speck);}
 tint=mix(flat_,rockc,steep);
 // light: a low warm sun, cool violet shade, flutes shaded from their own grooves
 float rough=(groove-.5)*1.5*steep+(speck-.5)*.12;
 float lit=clamp(light*1.18+rough*.5,0.,1.15);
 float sh=1.-occ;lit*=sh;
 vec3 shadeCol=mix(vec3(.47,.38,.52),vec3(.6,.42,.42),steep*.7);
 tint*=mix(shadeCol,vec3(1.1,1.03,.94),smoothstep(.02,.8,lit));
 stamp=.345+.02*steep;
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
 if(C.r>.995&&C.b<.6)tint=vec3(1.,.83,.45);
 else if(C.b>.995&&C.r<.8&&C.g>.9)tint=vec3(.62,.96,1.);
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
 // what nobody has scouted lies under a pall of dust; what nobody is watching is merely dim
 #ifndef UNIT
 if(fogArea.z>.5){vec2 fu=vec2(-P.z/fogArea.x,-P.x/fogArea.y)*.5+.5;vec2 fw=texture2D(fogMap,clamp(fu,.004,.996)).rg;
 float pall=1.-smoothstep(.12,.88,fw.r),dimm=1.-smoothstep(.2,.9,fw.g);
 float g=dot(tint,vec3(.36,.5,.14));tint=mix(tint,mix(vec3(g),tint,.55)*vec3(.66,.6,.68),dimm*.62);
 float roll=noise(P.xz*.055+storm.y*vec2(.05,.09))*.6+noise(P.xz*.15-storm.y*vec2(.07,.04))*.4;
 tint=mix(tint,mix(vec3(.3,.165,.15),vec3(.47,.27,.21),roll),pall*.94);stamp=mix(stamp,.35,step(.5,pall));}
 tint=mix(tint,vec3(.8,.45,.27),storm.x*.24);
 #endif
 gl_FragColor=vec4(tint,stamp);
 }`;
function noiseTexture() {
  let d = new Uint8Array(262144),
    s = 20261221;
  for (let i = 0; i < d.length; i++) ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0), (d[i] = s >>> 24));
  let t = new DataTexture(d, 256, 256);
  return (
    (t.wrapS = t.wrapT = RepeatWrapping),
    (t.minFilter = LinearMipmapLinearFilter),
    (t.magFilter = LinearFilter),
    (t.generateMipmaps = !0),
    (t.needsUpdate = !0),
    t
  );
}
function ink(renderer, world, camera) {
  let lightDir = new Vector3(0.56, 0.83, 0.41).normalize(),
    lightcam = new OrthographicCamera(-36, 36, 36, -36, 0.5, 101),
    shadow = new WebGLRenderTarget(1536, 1536, { depthTexture: new DepthTexture(1536, 1536) }),
    pass = new WebGLRenderTarget(1, 1, { depthTexture: new DepthTexture(1, 1) }),
    depth = new MeshBasicMaterial();
  lightcam.layers.set(1);
  let matrix = new Matrix4(),
    studio = { value: 0 },
    env = {
      haze: { value: new Vector2(12, 0.0098) },
      span: { value: 1 },
      clip: { value: new Vector2(0.28, 370) },
      fade: { value: new Vector2(20, 82) },
      dof: { value: new Vector2(100, 0) },
      fogMap: { value: null },
      fogArea: { value: new Vector4(1, 1, 0, 0) },
      storm: { value: new Vector2(0, 0) },
      drift: { value: new Vector3(0, 0, 1) },
    };
  function paint(type = 0) {
    return new ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      vertexColors: !0,
      defines: { TYPE: type },
      uniforms: {
        sun: { value: lightDir },
        toLight: { value: matrix },
        depthMap: { value: shadow.depthTexture },
        hit: { value: 0 },
        studio,
        haze: env.haze,
        span: env.span,
        fogMap: env.fogMap,
        fogArea: env.fogArea,
        storm: env.storm,
        ...(type === 3
          ? { noiseMap: { value: noiseTexture() }, paintMap: { value: null }, paintArea: { value: new Vector4(1, 1, 0, 0) } }
          : {}),
      },
    });
  }
  function paintWith({ head = '', body = '', uniforms = {}, defines = {} }) {
    let m = paint(0);
    ((m.vertexShader = vert.replace('//HEAD', () => head).replace('//BODY', () => body)),
      Object.assign(m.uniforms, uniforms),
      Object.assign(m.defines, defines));
    let d = new ShaderMaterial({
      vertexShader: m.vertexShader,
      fragmentShader: 'void main(){gl_FragColor=vec4(1.);}',
      vertexColors: !0,
      defines: m.defines,
      uniforms: m.uniforms,
    });
    return ((m.userData.depth = d), m);
  }
  let hooked = new Set(),
    hook = (mesh) => (hooked.add(mesh), mesh.layers.disable(1), mesh.layers.enable(2), mesh),
    unhook = (mesh) => hooked.delete(mesh),
    sand = paint(1),
    rock = paint(2),
    sky = new Mesh(
      new SphereGeometry(264, 40, 22),
      new ShaderMaterial({
        side: BackSide,
        depthWrite: !1,
        uniforms: { studio },
        vertexShader: `
 varying vec3 D;
 void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+D,1.);}
 `,
        fragmentShader: `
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
 }`,
      }),
    );
  ((sky.frustumCulled = !1), (sky.renderOrder = -3), world.add(sky));
  let screen = new Scene(),
    ortho = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    pix = new Vector2(),
    post = new ShaderMaterial({
      uniforms: {
        image: { value: pass.texture },
        depthTex: { value: pass.depthTexture },
        pixel: { value: pix },
        studio,
        clip: env.clip,
        fade: env.fade,
        dof: env.dof,
        storm: env.storm,
        drift: env.drift,
      },
      depthTest: !1,
      depthWrite: !1,
      vertexShader: `
 varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,
      fragmentShader: `
 varying vec2 st;uniform sampler2D image,depthTex;
 uniform vec2 pixel,clip,fade,dof,storm;uniform vec3 drift;uniform float studio;
 ${noise}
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
 if(storm.x>.01){ // sheets of dust driven across the view, pinned to the ground so they do not swim when the camera moves
 vec2 q=vec2((st.x-.5)*pixel.y/pixel.x,st.y-.5)*drift.z+drift.xy;q=mat2(.94,.34,-.34,.94)*q;float s=storm.y;
 float a1=noise(q*vec2(.035,.12)+vec2(-s*1.5,s*.1)),b1=noise(q*vec2(.11,.5)+vec2(-s*4.4,0.)),c1=noise(q*vec2(.3,2.2)+vec2(-s*11.,0.));
 float sheet=smoothstep(.42,.95,a1*.62+b1*.38),grit=smoothstep(.72,.95,c1)*smoothstep(.35,.7,b1);
 rgb=mix(rgb,vec3(.9,.58,.37),storm.x*(sheet*.3+.03));rgb+=vec3(.16,.12,.08)*grit*storm.x;}
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
 rgb=(rgb-.49)*1.044+.49;
 rgb*=1.-dot(uv,uv)*(.237-.137*studio);
 gl_FragColor=vec4(rgb+grain*.031,1.);
 }`,
    });
  screen.add(new Mesh(new PlaneGeometry(2, 2), post));
  let done = new WebGLRenderTarget(1, 1, { depthBuffer: !1 }),
    screen2 = new Scene(),
    softer = new ShaderMaterial({
      uniforms: { image: { value: done.texture }, pixel: { value: pix } },
      depthTest: !1,
      depthWrite: !1,
      vertexShader: post.vertexShader,
      fragmentShader: `varying vec2 st;uniform sampler2D image;uniform vec2 pixel;const vec3 LW=vec3(.3,.59,.11);
 void main(){vec3 c=texture2D(image,st).rgb;float m=dot(c,LW),n=dot(texture2D(image,st+vec2(0.,pixel.y)).rgb,LW),s=dot(texture2D(image,st-vec2(0.,pixel.y)).rgb,LW),e=dot(texture2D(image,st+vec2(pixel.x,0.)).rgb,LW),w=dot(texture2D(image,st-vec2(pixel.x,0.)).rgb,LW);
 float hi=max(m,max(max(n,s),max(e,w))),lo=min(m,min(min(n,s),min(e,w)));if(hi-lo<max(.05,hi*.11)){gl_FragColor=vec4(c,1.);return;}
 // blend along the line, not across it
 vec2 g=vec2(w-e,s-n),d=vec2(-g.y,g.x);float ne=dot(texture2D(image,st+pixel).rgb,LW),sw=dot(texture2D(image,st-pixel).rgb,LW),nw=dot(texture2D(image,st+pixel*vec2(-1.,1.)).rgb,LW),se=dot(texture2D(image,st+pixel*vec2(1.,-1.)).rgb,LW);
 d+=.5*vec2((ne+nw)-(se+sw),-((ne+se)-(nw+sw)))*vec2(-1.,1.)*-1.;float l=length(d);d=l>.001?d/l:vec2(0.);vec2 q=d*pixel;
 vec3 a=.5*(texture2D(image,st+q*.5).rgb+texture2D(image,st-q*.5).rgb),b=.5*a+.25*(texture2D(image,st+q*1.6).rgb+texture2D(image,st-q*1.6).rgb);float lb=dot(b,LW);gl_FragColor=vec4(lb<lo||lb>hi?a:b,1.);}`,
    });
  screen2.add(new Mesh(new PlaneGeometry(2, 2), softer));
  let smoothOn = !0;
  function size2(w, h) {
    (pass.setSize(w, h), done.setSize(w, h), pix.set(1 / w, 1 / h));
  }
  let spanNow = 36,
    snap = new Vector3();
  function frame(pt, lab = !1, span = 36) {
    ((studio.value = lab ? 1 : 0),
      span !== spanNow &&
        ((spanNow = span),
        (lightcam.left = lightcam.bottom = -span),
        (lightcam.right = lightcam.top = span),
        (lightcam.far = span * 2.8),
        lightcam.updateProjectionMatrix(),
        (env.span.value = span / 36)),
      lightcam.position.copy(lightDir),
      lightcam.lookAt(0, 0, 0),
      lightcam.updateMatrixWorld());
    let tx = (span * 2) / 1536,
      e = lightcam.matrixWorld.elements,
      dx = pt.x * e[0] + pt.y * e[1] + pt.z * e[2],
      dy = pt.x * e[4] + pt.y * e[5] + pt.z * e[6],
      sx = Math.round(dx / tx) * tx - dx,
      sy = Math.round(dy / tx) * tx - dy;
    if (
      (snap.set(pt.x + e[0] * sx + e[4] * sy, pt.y + e[1] * sx + e[5] * sy, pt.z + e[2] * sx + e[6] * sy),
      lightcam.position.copy(snap).addScaledVector(lightDir, span * 1.417),
      lightcam.lookAt(snap),
      lightcam.updateMatrixWorld(),
      matrix.multiplyMatrices(lightcam.projectionMatrix, lightcam.matrixWorldInverse),
      (world.overrideMaterial = depth),
      renderer.setRenderTarget(shadow),
      renderer.render(world, lightcam),
      (world.overrideMaterial = null),
      hooked.size)
    ) {
      let any = !1;
      for (let m of hooked) ((m.userData.paint = m.material), (m.material = m.material.userData.depth), (any = any || m.visible));
      (lightcam.layers.set(2),
        (renderer.autoClear = !1),
        any && renderer.render(world, lightcam),
        (renderer.autoClear = !0),
        lightcam.layers.set(1));
      for (let m of hooked) m.material = m.userData.paint;
    }
    (renderer.setRenderTarget(pass),
      renderer.render(world, camera),
      renderer.setRenderTarget(smoothOn ? done : null),
      renderer.render(screen, ortho),
      smoothOn && (renderer.setRenderTarget(null), renderer.render(screen2, ortho)));
  }
  return {
    set smooth(v) {
      smoothOn = v;
    },
    sand,
    rock,
    paint,
    paintWith,
    hook,
    unhook,
    frame,
    size: size2,
    env,
  };
}
var { sin: sin4, cos: cos4, min: min5, max: max5, sqrt: sqrt2, PI: PI4 } = Math,
  V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z),
  sat2 = (x) => min5(1, max5(x, 0)),
  smooth = (x) => sat2(x) ** 2 * (3 - 2 * sat2(x)),
  rand = (n) => {
    let v = sin4(n * 75.391 + 2.4) * 37491.13;
    return v - Math.floor(v);
  };
function createFx(world, ground) {
  let poly = new IcosahedronGeometry(1, 0),
    cube = new BoxGeometry(),
    ray = new CylinderGeometry(0.15, 1, 1, 6, 1, !1).rotateX(PI4 / 2),
    ball = new IcosahedronGeometry(1, 1),
    quad = new PlaneGeometry(2, 2),
    ring = new RingGeometry(0.86, 1, 40).rotateX(-PI4 / 2),
    disc = new CircleGeometry(1, 32).rotateX(-PI4 / 2),
    pool = [],
    group = new Group();
  ((group.name = 'Ejecta'), world.add(group));
  let cursor = 0,
    memo = new Map(),
    Z = V(0, 0, 1),
    glow = new ShaderMaterial({
      transparent: !0,
      depthWrite: !1,
      blending: AdditiveBlending,
      uniforms: { tint: { value: new Color(1, 0.43, 0.12) } },
      vertexShader:
        'varying vec2 q;void main(){q=uv*2.-1.;vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 q;uniform vec3 tint;void main(){float s=max(1.-length(q),0.);gl_FragColor=vec4(tint,.61*s*s*s);}',
    }),
    glowCool = glow.clone();
  glowCool.uniforms.tint.value = new Color(0.1, 0.75, 0.8);
  function fx2(g, color, point, x, y = x, z = x, direction = null, opacity = 1, spin = 0) {
    let o = pool[cursor++];
    o || ((o = new Mesh(g)), group.add(o), pool.push(o));
    let q = Math.floor(opacity * 16),
      key = color + q / 32,
      m = memo.get(key);
    return (
      m ||
        ((m = new MeshBasicMaterial({
          color: new Color().setHex(color, LinearSRGBColorSpace),
          transparent: opacity < 0.999,
          opacity: q / 16,
          depthWrite: opacity >= 0.999,
        })),
        color < 16121856 &&
          color !== 4923950 &&
          (m.onBeforeCompile = (sh) => {
            ((sh.vertexShader =
              `varying float grade;
` +
              sh.vertexShader.replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
     grade=dot(normalize(mat3(modelMatrix)*normal),vec3(.61,.71,.38));`,
              )),
              (sh.fragmentShader =
                `varying float grade;
` +
                sh.fragmentShader.replace(
                  '#include <color_fragment>',
                  `#include <color_fragment>
     diffuseColor.rgb*=.806+.19*step(-.05,grade)+.165*step(.43,grade);
     diffuseColor.rgb+=vec3(.117,.072,.05)*smoothstep(.65,.876,grade);`,
                )));
          }),
        memo.set(key, m)),
      (o.visible = !0),
      (o.material = m),
      (o.geometry = g),
      o.position.copy(point),
      o.scale.set(x, y, z),
      direction ? o.quaternion.setFromUnitVectors(Z, direction) : o.rotation.set(spin * 0.64, spin, spin * 0.16),
      o
    );
  }
  function halo(p, r2, cool = !1) {
    fx2(quad, 16768358, p, r2).material = cool ? glowCool : glow;
  }
  function flash(p, dir, age, k = 1) {
    let f2 = sat2(1 - age / 0.186),
      q = (1 - f2) * 2.3 * k;
    if (f2 > 0) {
      let h = p.clone().addScaledVector(dir, q + 0.32 * k);
      (halo(h, k * (2.9 + f2 * 3.8)),
        fx2(ray, 16741416, h.clone().addScaledVector(dir, 0.12 * k), k * f2 * 1.45, k * f2 * 1.45, 3.96 * f2 * k, dir),
        fx2(poly, 16774850, h, k * f2 * 1.05, k * f2 * 1.06, 2.445 * f2 * k, dir));
      for (let j = 0; j < 9; j++) {
        let a = (j * 6.283) / 9,
          d = V(cos4(a), sin4(a), cos4(a * 4.5))
            .addScaledVector(dir, 1.73)
            .normalize(),
          w = f2 * 0.268 * k;
        fx2(
          ray,
          j % 2 ? 16770177 : 16776155,
          h.clone().addScaledVector(d, (1.12 + rand(j)) * k * f2),
          w,
          w,
          (1 + rand(j) * 2.73) * k * f2,
          d,
        );
      }
    }
    if (age < 1.3)
      for (let i = 0; i < 6; i++) {
        let p2 = p.clone().addScaledVector(dir, (0.6 + rand(i + 781) * age * 2.59) * k);
        ((p2.x += (sin4(i * 8) * age * 0.89 - age * 0.63) * k),
          (p2.y += age * (0.72 + rand(i) * 1.61) * k),
          (p2.z += cos4(i * 8) * age * 0.92 * k),
          fx2(
            poly,
            i % 2 ? 15585452 : 16115151,
            p2,
            k * (0.252 + age * 0.58),
            k * (0.256 + age * 0.59),
            k * (0.21 + 0.56 * age),
            null,
            0.47 * sat2(1 - age / 1.3),
            i + age,
          ));
      }
  }
  function explode(p, a, k, big, seed) {
    if (a < 0 || a > 3.3) return;
    let grow = sat2(a * 5.8),
      fire = sat2(1 - a / 0.89);
    if (fire > 0) {
      let size2 = (1.24 + grow * 0.7) * k * fire;
      (halo(p, size2 * 3.9),
        fx2(ball, 16739866, p, size2 * 1.13),
        fx2(poly, 16772500, p, size2 * 1.33, size2 * 1.32, size2 * 1.26, null, 1, a * 4));
    }
    if (a < 0.417)
      for (let i = 0; i < (big ? 19 : 11); i++) {
        let ang = i * 2.4,
          dir = V(cos4(ang), sin4(ang), sin4(i * 21)).normalize(),
          len2 = k * (1.43 + rand(i) * 2.25),
          x = (1 - a / 0.417) * k * 0.24;
        fx2(ray, i % 3 ? 16772e3 : 16737316, p.clone().addScaledVector(dir, (0.47 + 1.26 * a) * len2), x, x, len2 * (1.22 - a * 2.35), dir);
      }
    let n = big ? 30 : 10;
    for (let j = 0; j < n; j++) {
      let an = rand(j + seed) * 2 * PI4,
        D2 = V(sin4(an), rand(j + 179) * 1.94 - 0.51, cos4(an)).normalize(),
        sp = k * (0.5 + rand(j + 164) * 1.4),
        q = p.clone().addScaledVector(D2, grow * sp * (0.85 + a * 0.83));
      ((q.y += a * (0.75 + rand(j) * 1.94) * k), (q.x -= a * 0.58 * k));
      let scale = max5(0, 0.136 + grow * 0.57 + a * 0.347) * (0.482 + rand(j + 7) * 0.888) * k;
      if (a < 0.31 + rand(j + 127) * 0.39)
        fx2(ball, [16678968, 16764500, 16729377, 16772230][j % 4], q, scale, scale, scale, null, 1, an + a * 1.3);
      else {
        let opacity = 1 - smooth((a - 0.538 - rand(j) * 0.46) / 1.26);
        opacity > 0.074 &&
          fx2(
            ball,
            big ? [3353145, 5126465, 6966088, 5783621][j % 4] : [12809808, 11232336, 14454623][j % 3],
            q,
            scale,
            scale,
            scale,
            null,
            opacity,
            an + a * 0.537,
          );
      }
    }
    for (let j = 0; j < (big ? 36 : 12); j++) {
      let dir = V(rand(j + seed + 5) - 0.5, rand(j + 93) - 0.28, rand(j - 8) - 0.5).normalize(),
        q = p.clone().addScaledVector(dir, (0.48 + a * 11) * (1.14 + 0.99 * rand(j + 154)) * sqrt2(k) * 0.7);
      ((q.y -= a * a * 8),
        !(q.y < ground(q.x, q.z) || a > 1.182 + rand(j) * 0.82) &&
          (j % 4 == 0
            ? fx2(cube, 3681077, q, 0.31 * k, 0.22 * k, 0.39 * k, null, 1, a * 10 + j)
            : a < 0.74 && fx2(ray, j % 3 ? 16772524 : 16747074, q, 0.077 * k, 0.077 * k, (0.23 + 1.6 * rand(j)) * k * (1 - a), dir)));
    }
  }
  function dust(p, age, seed, k = 1, life = 1.27) {
    let q = 1 - age / life;
    if (!(q <= 0 || q > 1))
      for (let i = 0; i < 4; i++) {
        let v = p.clone();
        ((v.x += ((rand(seed + i) * 2 - 1) * (0.64 + age) - age * 0.48) * k),
          (v.z += (rand(seed - i - 32) * 2 - 1) * (0.55 + age) * k),
          (v.y += age * (0.35 + rand(i + seed + 44) * 0.64) * k));
        let a = (0.285 + age * 0.487) * k;
        fx2(poly, i % 2 ? 16234116 : 13006925, v, a * 1.58, a * 0.75, a * 1.42, null, 0.64 * q, i + age);
      }
  }
  function debris(p, a, k, seed, colors = [9067084, 14272418, 4602697]) {
    if (!(a > 1.4))
      for (let j = 0; j < 16; j++) {
        let dir = V(rand(j + seed) - 0.5, 0.25 + rand(j + 31) * 0.7, rand(j + 77) - 0.5).normalize(),
          q = p.clone().addScaledVector(dir, a * (5 + 7 * rand(j + 3)) * k);
        if (((q.y -= a * a * 9), q.y < ground(q.x, q.z))) continue;
        let s = (0.18 + 0.3 * rand(j + 9)) * k;
        fx2(cube, colors[j % colors.length], q, s, s * 0.7, s * 1.2, null, 1, a * 9 + j);
      }
  }
  function shell(p, dir, k = 1, hot = !1) {
    (halo(p, 2.01 * k),
      fx2(ball, hot ? 16732192 : 16757033, p, 0.244 * k, 0.244 * k, 0.718 * k, dir),
      fx2(ball, 16776917, p, 0.178 * k, 0.178 * k, 0.862 * k, dir));
    let mid = p.clone().addScaledVector(dir, -1.6 * k);
    (fx2(ray, hot ? 16735785 : 16761925, mid, 0.156 * k, 0.156 * k, 3.2 * k, dir),
      fx2(ray, 16777163, mid, 0.091 * k, 0.091 * k, 3.2 * k, dir));
  }
  function blob(p, sx, sz, opacity) {
    opacity > 0.0625 && fx2(ball, 4923950, p, sx, 0.06, sz, null, opacity);
  }
  return {
    fx: fx2,
    halo,
    flash,
    explode,
    dust,
    debris,
    shell,
    blob,
    ring,
    disc,
    cube,
    ball,
    poly,
    ray,
    begin() {
      cursor = 0;
    },
    end() {
      for (let i = cursor; i < pool.length; i++) pool[i].visible = !1;
    },
    group,
  };
}
var { sin: sin5, cos: cos5, min: min6, max: max6, abs: abs3, exp, sqrt: sqrt3, PI: PI5, floor: floor2, hypot: hypot3 } = Math,
  GRAV = 5,
  STRIDE = 16,
  sat3 = (x) => min6(1, max6(0, x)),
  hash = (v) => {
    let q = sin5(v * 127.1 + 311.7) * 43758.5453;
    return q - floor2(q);
  },
  mix = (a, b, u) => a + (b - a) * u,
  SOOT = 3879229,
  SOOT2 = 5062726,
  SOOT3 = 6705999,
  TAN = 13081718,
  TAN2 = 13873290,
  EARTH = 11567711,
  EARTH2 = 9396551,
  CREAM = 15392718,
  GREY = 9404536,
  wind = 'const vec3 wind=vec3(.95,0.,-.42);',
  WX = 0.95,
  WZ = -0.42,
  Pool = class {
    constructor(cap) {
      ((this.cap = cap),
        (this.a = new Float32Array(cap * STRIDE)),
        (this.end = new Float64Array(cap)),
        (this.n = this.m = 0),
        (this.lo = 1e9),
        (this.hi = -1),
        (this.buf = new InstancedInterleavedBuffer(this.a, STRIDE, 1)),
        this.buf.setUsage(DynamicDrawUsage),
        (this.over = 0));
    }
    bind(g) {
      return (['iA', 'iB', 'iC', 'iD'].forEach((k, i) => g.setAttribute(k, new InterleavedBufferAttribute(this.buf, 4, i * 4))), g);
    }
    set(i, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3) {
      let a = this.a;
      ((i *= STRIDE),
        (a[i] = a0),
        (a[i + 1] = a1),
        (a[i + 2] = a2),
        (a[i + 3] = a3),
        (a[i + 4] = b0),
        (a[i + 5] = b1),
        (a[i + 6] = b2),
        (a[i + 7] = b3),
        (a[i + 8] = c0),
        (a[i + 9] = c1),
        (a[i + 10] = c2),
        (a[i + 11] = c3),
        (a[i + 12] = d0),
        (a[i + 13] = d1),
        (a[i + 14] = d2),
        (a[i + 15] = d3));
    }
    touch(i) {
      (i < this.lo && (this.lo = i), i > this.hi && (this.hi = i));
    }
    add(a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3) {
      this.n >= this.cap && this.sweep(a3);
      let i = this.n;
      (i >= this.cap ? (i = this.over++ % this.cap) : this.n++,
        (this.end[i] = a3 + b3),
        this.set(i, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3),
        this.touch(i));
    }
    now(a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3) {
      this.m < this.cap && this.set(this.m++, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1, d2, d3);
    }
    sweep(t) {
      let { a, end } = this;
      for (let i = 0; i < this.n;)
        if (end[i] <= t) {
          let l = --this.n;
          i < l && (a.copyWithin(i * STRIDE, l * STRIDE, (l + 1) * STRIDE), (end[i] = end[l]), this.touch(i));
        } else i++;
    }
    begin(t) {
      (this.sweep(t), (this.m = this.n));
    }
    flush(...geos) {
      let { buf } = this;
      (this.m > this.n && (this.touch(this.n), this.touch(this.m - 1)),
        this.hi >= this.lo &&
          this.lo < this.m &&
          (buf.clearUpdateRanges(),
          buf.addUpdateRange(this.lo * STRIDE, (min6(this.hi, this.m - 1) - this.lo + 1) * STRIDE),
          (buf.needsUpdate = !0)),
        (this.lo = 1e9),
        (this.hi = -1));
      for (let g of geos) g.instanceCount = this.m;
    }
    clear() {
      this.n = this.m = 0;
    }
  };
function puffTexture() {
  let h = new Float32Array(16384),
    d = new Uint8Array(16384 * 4),
    s = 77123,
    r2 = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296,
    bumps = (n, r0, r1, amp) => {
      for (let i = 0; i < n; i++) {
        let x = r2() * 128,
          y = r2() * 128,
          R = mix(r0, r1, r2()),
          R1 = floor2(R),
          lift = r2() * 0.25;
        for (let j = -R1; j <= R1; j++)
          for (let k = -R1; k <= R1; k++) {
            let q = (j * j + k * k) / (R * R);
            if (q >= 1) continue;
            let p = ((((floor2(y) + j) % 128) + 128) % 128) * 128 + ((((floor2(x) + k) % 128) + 128) % 128),
              v = ((sqrt3(1 - q) * R) / r1 + lift) * amp;
            v > h[p] && (h[p] = v);
          }
      }
    };
  bumps(46, 16, 30, 1);
  let big = h.slice();
  (h.fill(0), bumps(150, 8, 14, 1));
  for (let i = 0; i < h.length; i++) h[i] = big[i] * 0.8 + h[i] * 0.2;
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      let i = y * 128 + x,
        dx = h[y * 128 + ((x + 1) % 128)] - h[y * 128 + ((x + 128 - 1) % 128)],
        dy = h[((y + 1) % 128) * 128 + x] - h[((y + 128 - 1) % 128) * 128 + x];
      ((d[i * 4] = 128 + max6(-127, min6(127, -dx * 620))),
        (d[i * 4 + 1] = 128 + max6(-127, min6(127, -dy * 620))),
        (d[i * 4 + 2] = 255 * sat3(h[i] / 1.2)),
        (d[i * 4 + 3] =
          128 +
          60 * sin5((x / 128) * 2 * PI5 + 2 * sin5((y / 128) * 2 * PI5)) +
          60 * sin5((y / 128) * 4 * PI5 + 1.5 * sin5((x / 128) * 2 * PI5))));
    }
  let t = new DataTexture(d, 128, 128);
  return (
    (t.wrapS = t.wrapT = RepeatWrapping),
    (t.minFilter = LinearMipmapLinearFilter),
    (t.magFilter = LinearFilter),
    (t.generateMipmaps = !0),
    (t.needsUpdate = !0),
    t
  );
}
var unpack = 'vec3 rgb(float c){return vec3(floor(c/65536.),floor(mod(c,65536.)/256.),mod(c,256.))/255.;}',
  lobeHead = `attribute vec4 iA,iB,iC,iD;uniform float clock;${wind}
 vec4 lobe(){float a=clock-iA.w;if(a<0.||a>=iB.w)return vec4(0.,-900.,0.,0.);
 float e=1.-exp(-iC.w*a),u=a/iB.w,s=1.-.62*smoothstep(.5,1.,u);
 return vec4(iA.xyz+iB.xyz*e+(vec3(0.,1.,0.)+wind*.5)*iC.z*a,(mix(iC.x,iC.y,e)*(1.+.25*u))*sqrt(max(0.,s))*min(1.,.35+a*14.));}`,
  lobeVert = `${lobeHead}${unpack}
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
 }`,
  lobeFrag = `
 uniform sampler2D puff;uniform vec3 sunV,upV;uniform vec2 haze;
 varying vec2 q;varying vec3 base,wp;varying vec4 k;varying vec2 off;varying float dist,near;
 void main(){
 float r2=dot(q,q),r=sqrt(r2);
 vec4 h=texture2D(puff,q*(.27+.07*r2)*(.8+.5*k.w)+off);
 // scalloped edge, more broken with age
 if(r>.68+.44*h.b-.1*k.z||h.b+.35*(1.-r)<smoothstep(.62,1.,k.z)*1.05)discard;
 vec2 b=h.rg*2.-1.;
 // finer lumps when it is big on the screen
 if(near>.01){vec4 g=texture2D(puff,q*(.72+.2*r2)+off*1.9+.37);b=b*(1.-.25*near)+(g.rg*2.-1.)*.55*near;h.b+=(g.b-.6)*.38*near;}
 float z=sqrt(max(0.,1.-r2));
 vec3 n=normalize(vec3(q*1.1+b*.8,z+.15));
 float l=dot(n,sunV)*.8+(h.b-.55)*.55;
 float mid=smoothstep(-.02,.05,l),hi=smoothstep(.46,.53,l);
 vec3 c=base*mix(vec3(.66,.58,.72),vec3(1.),mid);
 c*=mix(.89,1.,smoothstep(.21,.25,l));
 c=mix(c,base*1.1+vec3(.095,.065,.035),hi);
 c*=.86+.14*smoothstep(.30,.36,h.b);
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
 f=mix(f,vec3(.86,.21,.07),smoothstep(.20,.23,t));
 f=mix(f,vec3(1.,.49,.10),smoothstep(.38,.41,t));
 f=mix(f,vec3(1.,.76,.24),smoothstep(.62,.65,t));
 f=mix(f,vec3(1.,.95,.70),smoothstep(.98,1.01,t));
 c=mix(c,f,smoothstep(.08,.10,t));}
 float hz=(1.-exp(-max(0.,dist-haze.x)*haze.y))*.66;
 c=mix(c,vec3(1.,.77,.58),hz);
 gl_FragColor=vec4(c,.36);
 #endif
 }`,
  shadeFrag = 'varying vec2 q;void main(){if(dot(q,q)>.8)discard;gl_FragColor=vec4(1.);}',
  chipHead = `attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}
 vec3 turn(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}`,
  chipBody = `
 {float a=clock-iA.w;
 if(a<0.||a>=iB.w){pos=vec3(0.,-900.,0.);}
 else{
 float rest=iC.w+iC.y*.4,h0=max(0.,iA.y-rest),tl=(iB.y+sqrt(max(0.,iB.y*iB.y+10.*h0)))/5.,v2=.34*(5.*tl-iB.y),t2=.4*v2,b=clamp(a-tl,0.,t2),t1=min(a,tl);
 vec3 c=iA.xyz+iB.xyz*t1;c.y-=2.5*t1*t1;c.xz+=iB.xz*.42*b;c.y=max(rest,c.y)+v2*b-2.5*b*b;
 // turns a whole number of times, so it ends up lying flat
 float s=clamp(a/(tl+t2),0.,1.);vec3 ax=normalize(vec3(sin(iD.z*9.),.25,cos(iD.z*9.)));float ang=6.2832*iD.w*(1.-(1.-s)*(1.-.35*s));
 float yaw=iD.z*17.;mat3 Y=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw));
 pos=turn(Y*(pos*iC.xyz),ax,ang);nor=turn(Y*(nor/iC.xyz),ax,ang);nor=normalize(nor);
 c.y-=smoothstep(iB.w-1.4,iB.w,a)*(iC.y+.25);
 pos=pos+c;lin=pow(rgb(iD.x),vec3(2.2));
 if(a<iD.y)lin=mix(vec3(1.,.4,.05),vec3(.75,.09,.02),step(.6,a/iD.y));
 }mm=mat4(1.);}`,
  streakVert = `attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}varying vec2 q;varying vec3 col;varying vec4 k;
 vec3 at(float a){float e=iD.y>0.?(1.-exp(-iD.y*a))/iD.y:a;return iA.xyz+iB.xyz*e-vec3(0.,.5*iC.z*a*a,0.);}
 void main(){float a=clock-iA.w,u=a/iB.w;q=position.xy;col=rgb(iD.x);k=vec4(u,iC.w,iD.z,0.);
 if(a<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 v=viewMatrix*vec4(at(a),1.);
 if(iC.w>.5){float s=iC.x*(iC.w>1.5?1.-u*u:(.55+.6*sqrt(u))*(1.-.55*u*u)),r=iD.z*6.283;v.xy+=mat2(cos(r),sin(r),-sin(r),cos(r))*q*s;}
 else{vec4 w=viewMatrix*vec4(at(max(0.,a-.05)),1.);vec2 d=v.xy-w.xy;float l=length(d);d=l>.0001?d/l:vec2(0.,1.);
 v.xy+=d*(q.y-1.)*.5*max(iC.x,iC.y*(1.-u*.75))+vec2(-d.y,d.x)*q.x*iC.x*(1.-u*u);}
 v.xyz*=1.-iD.w/max(1.,-v.z);
 gl_Position=projectionMatrix*v;}`,
  streakFrag = `varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float r=length(q);vec3 c=col;
 if(k.y<.5){float w=abs(q.x);if(w>.5+.5*q.y||w>1.6-1.6*q.y)discard;c=mix(vec3(1.,.97,.78),col,step(.32,w+.35*(1.-q.y)*.5+k.x*.3));}
 else if(k.y<1.5){float an=atan(q.y,q.x)+k.z*9.,s=.40+.34*pow(abs(cos(an*2.5)),7.)+.26*pow(abs(cos(an*3.5+1.)),9.);if(r>s)discard;c=r<s*.62?vec3(1.,.985,.86):r<s*.82?mix(col,vec3(1.,.9,.5),.5):col;}
 else if(r>1.)discard;
 gl_FragColor=vec4(c,1.);}`,
  flatVert = `attribute vec4 iA,iB,iC,iD;uniform float clock;${unpack}varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float a=clock-iA.w;q=position.xy;col=rgb(iC.x);k=vec4(iC.y,iC.z,a/iB.w,iC.w);
 if(a<0.||a>=iB.w){gl_Position=vec4(2.,2.,2.,1.);return;}
 float c=cos(iB.z),s=sin(iB.z);vec2 p=q*iB.xy;
 vec4 v=viewMatrix*vec4(iA.xyz+vec3(p.x*c-p.y*s,0.,p.x*s+p.y*c),1.);v.xyz*=1.-.25/max(1.,-v.z);gl_Position=projectionMatrix*v;}`,
  flatFrag = `uniform sampler2D puff;varying vec2 q;varying vec3 col;varying vec4 k;
 void main(){float r=length(q);if(r>1.)discard;
 if(k.y<.5){float a=k.x*(.65*smoothstep(1.,.55,r)+.35*step(r,.78));gl_FragColor=vec4(col*a,a);}
 else if(k.y<1.5){float f=(1.-k.z)*(1.-k.z)*k.x,g=(1.-r)*(1.-r)*.7+.2*step(r,.62)+.2*step(r,.34);gl_FragColor=vec4(col*g*f,g*f*.5);}
 else{float an=atan(q.y,q.x),h=texture2D(puff,vec2(an*.4775,r*.35+k.w)).b,e=1.-exp(-3.6*k.z),R=e*(.8+.2*h),w=.30*(1.-k.z)*(.5+.8*h);
 float a=step(r,R)*step(R-w,r)*k.x*(1.-smoothstep(.55,1.,k.z));if(a<.01)discard;gl_FragColor=vec4(col*a,a);}
 }`,
  scarVert =
    'attribute vec4 mark;varying vec2 q;varying vec2 s;void main(){q=mark.xy;s=mark.zw;vec4 v=viewMatrix*vec4(position,1.);v.xyz*=1.-.2/max(1.,-v.z);gl_Position=projectionMatrix*v;}',
  scarFrag = `uniform sampler2D puff;varying vec2 q;varying vec2 s;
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
 if(a<.02)discard;gl_FragColor=vec4(c*a,a);}`,
  SLOTS = 6,
  PARTS = 512,
  VERTS = 19500,
  LAST = 8,
  shatHead = `attribute float pid;uniform highp sampler2D partTex;uniform mat4 slotM[${SLOTS}];uniform vec4 slotA[${SLOTS}],slotD[${SLOTS}];uniform float clock;
 vec3 turn(vec3 v,vec3 a,float r){float c=cos(r),s=sin(r);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}`,
  shatBody = `{
 int id=int(pid+.5),sl=id/${PARTS},pn=id-sl*${PARTS};
 vec4 A=texelFetch(partTex,ivec2(pn,sl*2),0),B=texelFetch(partTex,ivec2(pn,sl*2+1),0),S=slotA[sl],D=slotD[sl];
 mat4 M=slotM[sl];mat3 R=mat3(M);float a=max(0.,clock-S.x),K=S.y,gy=S.z;
 vec4 h=fract(sin(vec4(12.99,78.23,37.72,59.41)*(float(pn)*.173+S.w*.619+1.7))*4375.85);
 vec3 c=(M*vec4(A.xyz,1.)).xyz,o=R*(pos-A.xyz),n=R*nor,mid=M[3].xyz,up=vec3(0.,1.,0.);mid.y=gy;
 float hn=clamp((c.y-gy)/D.w,0.,1.),tall=clamp(D.w/16.,.35,1.);
 // the foot goes first; the floors above drop on to it and lean over before they break up
 float tb=mix(.02+.16*h.x,(.34+.62*hn+.2*h.x)*tall,smoothstep(.12,.45,hn))/sqrt(K);
 vec3 dir=normalize(D.xyz+vec3(0.,1e-3,0.)),lean=normalize(cross(up,dir)+1e-4);
 float p=min(a,tb),drop=min(c.y-gy,2.8*p*p*smoothstep(.12,.4,hn)*(1.+D.w*.03)),th=.34*p*p*smoothstep(.1,.5,hn);
 vec3 q0=turn(c-mid-up*drop,lean,th);c=mid+q0;o=turn(o,lean,th);n=turn(n,lean,th);
 float f=a-tb;
 if(f>0.){
 vec2 out2=q0.xz+D.xz*D.w*.18+(h.xy-.5)*3.;vec2 rad=out2/max(.6,length(out2));float heavy=1./(1.+.07*B.y);
 vec3 v=vec3(0.);v.xz=(rad*mix(4.5+8.5*h.y*h.y,2.+4.*h.y,hn)+D.xz*(1.+2.4*h.z))*K*heavy;
 v.y=mix(2.+8.5*h.z*h.z,-.6+3.*h.z,hn)*K*heavy;
 float rest=gy+B.x*.75+.05,h0=max(0.,c.y-rest),tl=(v.y+sqrt(max(0.,v.y*v.y+10.*h0)))/5.,tt=min(f,tl),after=f-tt;
 c+=v*tt;c.y-=2.5*tt*tt;c.y=max(rest,c.y);
 float hop=.2*(5.*tl-v.y),t3=min(after,.4*hop);c.y+=hop*t3-2.5*t3*t3;c.xz+=v.xz*.13*(1.-exp(-3.*after));
 // tumble so that it comes down on its broad side
 float s=clamp(f/(tl+.4*hop),0.,1.);s=s*(1.35-.35*s);
 vec3 thin=R*(B.z<.5?vec3(1.,0.,0.):B.z<1.5?up:vec3(0.,0.,1.)),ax=cross(thin,up);bool flat_=abs(thin.y)>.7;
 ax=flat_?vec3(rad.y,0.,-rad.x):normalize(ax);
 float turns=floor(h.w*(B.y>5.?1.6:2.7)),ang=(flat_?0.:1.5708*(h.x>.5?1.:-1.))+6.2832*turns;
 vec3 tip=normalize(vec3(h.z-.5,.01,h.x-.5));
 o=turn(turn(turn(o,ax,ang*s),up,(h.y-.5)*2.6*s),tip,.2*s);n=turn(turn(turn(n,ax,ang*s),up,(h.y-.5)*2.6*s),tip,.2*s);
 float go=B.w>.5?3.4:5.;c.y-=smoothstep(go+1.2*h.x,go+2.4+.5*h.x,a)*(2.2*B.x+.6);
 lin*=1.-(.25+.3*h.w)*clamp(f*1.4,0.,1.);
 }
 if(clock<S.x-.001||a>${LAST}.)o=vec3(0.),c=vec3(0.,-900.,0.);
 pos=c+o;nor=n;mm=mat4(1.);}`;
function createBoom(world, groundAt2, paper, F3) {
  let clock = { value: 0 },
    puff = { value: puffTexture() },
    sun = new Vector3(0.56, 0.83, 0.41).normalize(),
    sunV = { value: new Vector3() },
    upV = { value: new Vector3(0, 1, 0) },
    haze = paper.env.haze,
    now = 0,
    D2 = 150,
    LX2 = 0,
    LZ2 = 0,
    full = !1,
    wrecks = 0,
    crowd = 0,
    back = new Vector3(0, 0.8, 0.6),
    add = (mesh, name, order2 = 0) => ((mesh.name = name), (mesh.frustumCulled = !1), (mesh.renderOrder = order2), world.add(mesh), mesh),
    igeo = (pos, idx) => {
      let g = new InstancedBufferGeometry();
      return (g.setAttribute('position', new Float32BufferAttribute(pos, 3)), idx && g.setIndex(idx), (g.instanceCount = 0), g);
    },
    quad = () => igeo([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]),
    dome = () => {
      let p = [0, 0, 1],
        ix2 = [],
        ring = (n, r2, z, o) => {
          for (let i = 0; i < n; i++) {
            let a = ((i + o) / n) * 2 * PI5;
            p.push(cos5(a) * r2, sin5(a) * r2, z);
          }
        };
      (ring(7, 0.52, 0.85, 0), ring(14, 0.87, 0.49, 0), ring(14, 1.06, -0.02, 0.5));
      for (let i = 0; i < 7; i++) {
        let j = (i + 1) % 7,
          a = 1 + i,
          b = 1 + j,
          c = 8 + i * 2,
          d = 8 + i * 2 + 1,
          e = 8 + j * 2;
        ix2.push(0, a, b, a, c, d, a, d, b, b, d, e);
      }
      for (let i = 0; i < 14; i++) {
        let j = (i + 1) % 14,
          a = 8 + i,
          b = 8 + j,
          c = 22 + i,
          d = 22 + j;
        ix2.push(a, c, b, b, c, d);
      }
      return igeo(p, ix2);
    },
    keep = {
      transparent: !0,
      depthWrite: !1,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    },
    lobes = new Pool(720),
    gl = lobes.bind(dome()),
    gls = lobes.bind(quad()),
    lu = { clock, puff, sunV, upV, haze };
  add(new Mesh(gl, new ShaderMaterial({ uniforms: lu, vertexShader: lobeVert, fragmentShader: lobeFrag })), 'Lobes');
  let sm2 = new ShaderMaterial({
    uniforms: { clock },
    vertexShader: `${lobeHead}varying vec2 q;void main(){vec4 c=lobe();q=position.xy;vec4 v=viewMatrix*vec4(c.xyz,1.);v.xy+=q*c.w;gl_Position=projectionMatrix*v;}`,
    fragmentShader: shadeFrag,
  });
  ((sm2.userData.depth = sm2), paper.hook(add(new Mesh(gls, sm2), 'Lobe_shadows')).layers.disable(0));
  let veil = new Pool(260),
    gv = veil.bind(dome());
  add(
    new Mesh(
      gv,
      new ShaderMaterial({
        uniforms: lu,
        defines: { SOFT: 1 },
        vertexShader: lobeVert,
        fragmentShader: lobeFrag.replace('gl_FragColor=vec4(c,k.y);', 'gl_FragColor=vec4(c*k.y,k.y);'),
        ...keep,
        depthWrite: !0,
        blendSrcAlpha: OneFactor,
        blendDstAlpha: ZeroFactor,
      }),
    ),
    'Smoke_screens',
    6,
  );
  let chips2 = new Pool(420),
    gc = (() => {
      let b = new BoxGeometry(1, 1, 1).toNonIndexed(),
        p = b.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i),
          k = (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0);
        p.setXYZ(i, x * (0.72 + 0.5 * hash(k)), y * (0.8 + 0.4 * hash(k + 20)), z * (0.7 + 0.55 * hash(k + 40)));
      }
      b.computeVertexNormals();
      let g = igeo(p.array);
      return (
        g.setAttribute('normal', b.attributes.normal),
        g.setAttribute('color', new BufferAttribute(new Float32Array(p.count * 3).fill(0.3), 3)),
        chips2.bind(g)
      );
    })();
  paper.hook(add(new Mesh(gc, paper.paintWith({ head: chipHead, body: chipBody, uniforms: { clock } })), 'Chips'));
  let streaks = new Pool(900),
    gs = streaks.bind(quad());
  add(
    new Mesh(
      gs,
      new ShaderMaterial({ uniforms: { clock }, vertexShader: streakVert, fragmentShader: streakFrag, side: DoubleSide, ...keep }),
    ),
    'Streaks',
    8,
  );
  let flats = new Pool(420),
    gf = flats.bind(quad().rotateX(0));
  add(
    new Mesh(
      gf,
      new ShaderMaterial({ uniforms: { clock, puff }, vertexShader: flatVert, fragmentShader: flatFrag, side: DoubleSide, ...keep }),
    ),
    'Flats',
    2,
  );
  let SCARS = 160,
    sp = new Float32Array(SCARS * 27),
    sk = new Float32Array(SCARS * 36),
    si = [],
    burnt = [],
    scarN = 0;
  for (let i = 0; i < SCARS; i++)
    for (let y = 0; y < 2; y++)
      for (let x = 0; x < 2; x++) {
        let a = i * 9 + y * 3 + x;
        si.push(a, a + 3, a + 1, a + 1, a + 3, a + 4);
      }
  let gm = new BufferGeometry(),
    spA = new BufferAttribute(sp, 3),
    skA = new BufferAttribute(sk, 4);
  (gm.setAttribute('position', spA),
    gm.setAttribute('mark', skA),
    gm.setIndex(si),
    gm.setDrawRange(0, 0),
    add(
      new Mesh(gm, new ShaderMaterial({ uniforms: { puff }, vertexShader: scarVert, fragmentShader: scarFrag, side: DoubleSide, ...keep })),
      'Scars',
      1,
    ));
  let vp = new Float32Array(SLOTS * VERTS * 3),
    vn2 = new Float32Array(vp.length),
    vc = new Float32Array(vp.length),
    vi = new Float32Array(SLOTS * VERTS),
    AT = [
      [vp, 3],
      [vn2, 3],
      [vc, 3],
      [vi, 1],
    ].map(([a, n]) => {
      let b = new BufferAttribute(a, n);
      return (b.setUsage(DynamicDrawUsage), b);
    }),
    pt = new Float32Array(PARTS * SLOTS * 2 * 4),
    partTex = new DataTexture(pt, PARTS, SLOTS * 2, RGBAFormat, FloatType);
  partTex.needsUpdate = !0;
  let su = {
      clock,
      partTex: { value: partTex },
      slotM: { value: Array.from({ length: SLOTS }, () => new Matrix4()) },
      slotA: { value: Array.from({ length: SLOTS }, () => new Vector4(-99, 1, 0, 0)) },
      slotD: { value: Array.from({ length: SLOTS }, () => new Vector4(1, 0, 0, 10)) },
    },
    smat = paper.paintWith({ head: shatHead, body: shatBody, uniforms: su });
  smat.side = smat.userData.depth.side = DoubleSide;
  let sgeo = () => {
      let g = new BufferGeometry();
      ['position', 'normal', 'color', 'pid'].forEach((k, i) => g.setAttribute(k, AT[i]));
      let x = new BufferAttribute(new Uint32Array(SLOTS * VERTS), 1);
      return (x.setUsage(DynamicDrawUsage), g.setIndex(x), g.setDrawRange(0, 0), g);
    },
    g1 = sgeo(),
    g2 = sgeo(),
    falls = add(new Mesh(g1, smat), 'Falling'),
    fallS = paper.hook(add(new Mesh(g2, smat), 'Falling_shadow'));
  (fallS.layers.disable(0), (falls.visible = fallS.visible = !1));
  let slots = Array.from({ length: SLOTS }, () => null),
    listed = '',
    cast = 0,
    warm = 4,
    relist = () => {
      warm > 0 && !--warm && (listed = '');
      let far = D2 > 190,
        key = slots.map((s) => (s ? s.no + (now - s.t > 6 ? 'o' : '') : '-')).join() + far;
      if (key !== listed) {
        listed = key;
        for (let [g, big] of [
          [g1, far],
          [g2, !0],
        ]) {
          let ix2 = g.index.array,
            k = 0;
          for (let i = 0; i < SLOTS; i++) {
            let s = slots[i];
            if (!s || (g === g2 && s.no <= cast - 3)) continue;
            let only = big || now - s.t > 6;
            for (let [f2, n, small] of s.runs) if (!(only && small)) for (let v = i * VERTS + f2, e = v + n; v < e; v++) ix2[k++] = v;
          }
          (g.index.clearUpdateRanges(), k && (g.index.addUpdateRange(0, k), (g.index.needsUpdate = !0)), g.setDrawRange(0, k));
        }
        ((falls.visible = warm > 0 || k1()), (fallS.visible = warm > 0 || g2.drawRange.count > 0));
      }
    },
    k1 = () => g1.drawRange.count > 0,
    S = 1,
    dense = !1,
    R = () => (S = (Math.imul(S, 1664525) + 1013904223) >>> 0) / 4294967296,
    RR = (a, b) => a + (b - a) * R(),
    pick2 = (a) => a[floor2(R() * a.length)],
    lobe = (t, x, y, z, dx, dy, dz, life, r0, r1, rise, drag2, col, heat = 0, under2 = 0) => {
      let drop = R() < (dense ? 0.25 : 0.7) * sat3((lobes.n - 260) / 300),
        sd = R() * 50;
      drop || lobes.add(x, y, z, t, dx, dy, dz, life, r0, r1, rise, drag2, col, heat, sd, under2);
    },
    chip = (t, x, y, z, vx, vy, vz, life, a, b, c, rest, col, burn = 0, turns = 2) =>
      chips2.add(x, y, z, t, vx, vy, vz, life, a, b, c, rest, col, burn, R() * 6, turns),
    streak = (t, x, y, z, vx, vy, vz, life, w, len2, col = 16751150, grav = GRAV, drag2 = 1.6) =>
      streaks.add(x, y, z, t, vx, vy, vz, life, w, len2, grav, 0, col, drag2, 0, 0),
    star = (t, x, y, z, r2, life, col = 16753966, fwd = r2) => streaks.add(x, y, z, t, 0, 0, 0, life, r2, 0, 0, 1, col, 0, R(), fwd),
    flat = (t, x, y, z, r2, life, col, op, sort) => flats.add(x, y, z, t, r2, r2, R() * 6, life, col, op, sort, R(), 0, 0, 0, 0),
    sparks = (t, x, y, z, n, v, life, w, len2, up2 = 0.35) => {
      for (let i = 0; i < n; i++) {
        let a = R() * 2 * PI5,
          e = RR(up2 - 0.35, 1),
          c = sqrt3(max6(0, 1 - e * e)),
          s = v * RR(0.55, 1.25);
        streak(
          t + R() * 0.04,
          x,
          y,
          z,
          cos5(a) * c * s,
          e * s,
          sin5(a) * c * s,
          life * RR(0.55, 1.2),
          w * RR(0.7, 1.2),
          len2 * RR(0.7, 1.4),
          R() < 0.35 ? 16766046 : 16747046,
        );
      }
    },
    thrown = (t, x, y, z, vx, vy, vz, size2, col, burn, n, g, rs) => {
      let rest = groundAt2(x + vx * 1.6, z + vz * 1.6),
        h = max6(0, y - rest),
        tl = (vy + sqrt3(vy * vy + 2 * GRAV * h)) / GRAV;
      chip(
        t,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        tl + RR(6, 9),
        size2 * RR(1, 1.7),
        size2 * RR(0.35, 0.6),
        size2 * RR(0.8, 1.3),
        rest,
        col,
        burn,
        1 + floor2(R() * 3),
      );
      for (let i = 1; i <= n; i++) {
        let a = 0.06 + (min6(tl * 0.9, 1.45) * (i - 0.5)) / n,
          q = 1 - (0.6 * i) / n;
        lobe(
          t + a + 0.03,
          x + vx * a,
          y + vy * a - (GRAV / 2) * a * a,
          z + vz * a,
          WX * 0.3,
          0.4,
          WZ * 0.3,
          RR(0.6, 0.8),
          rs * q * 0.8,
          rs * q * 1.15,
          0.5,
          3,
          g ? (i % 2 ? SOOT2 : SOOT3) : TAN,
          g ? 0.3 : 0,
        );
      }
      return tl;
    },
    skirt = (t, x, z, n, r0, reach, size2, life, drag2 = 2.6, cols = [TAN, TAN2, TAN], lift = 0.06) => {
      for (let i = 0; i < n;) {
        let a0 = R() * 2 * PI5,
          far = RR(0.45, 1.2),
          m = min6(n - i, 1 + floor2(R() * 4)),
          big = RR(0.85, 1.5);
        for (let j = 0; j < m; j++, i++) {
          let a = a0 + (j ? RR(-0.38, 0.38) : 0),
            c = cos5(a),
            s = sin5(a),
            d = reach * far * (j ? RR(0.72, 1.12) : 1),
            q = size2 * big * (j ? RR(0.4, 0.8) : 1),
            gx = x + c * r0,
            gz = z + s * r0;
          lobe(
            t + R() * 0.08,
            gx,
            groundAt2(gx, gz) + q * 0.1,
            gz,
            c * d,
            d * lift * R(),
            s * d,
            life * RR(0.75, 1.15) * (j ? 0.85 : 1),
            q * 0.35,
            q,
            0.18,
            drag2,
            pick2(cols),
          );
        }
      }
    },
    fireball = (t, x, y, z, n, k, life, heat, up2 = 1, dx = 0, dz = 0) => {
      for (let i = 0; i < n; i++) {
        let a = i * 2.4 + R(),
          e = RR(-0.25, 1),
          c = sqrt3(1 - e * e),
          d = k * RR(0.75, 1.35),
          q = RR(0.62, 1.05) * k;
        lobe(
          t + R() * 0.05,
          x,
          y,
          z,
          cos5(a) * c * d + dx * k,
          (e * 0.8 + 0.35) * d * up2,
          sin5(a) * c * d + dz * k,
          life * RR(0.7, 1.2),
          q * 0.42,
          q,
          k * 0.42 * up2,
          4.2,
          pick2([SOOT, SOOT, SOOT2, SOOT3]),
          heat * RR(0.7, 1.35),
          0.9,
        );
      }
    },
    pop = (t, x, y, z, k) => {
      (star(t, x, y, z, 1.9 * k, 0.12),
        fireball(t, x, y, z, 4, 1.15 * k, 1.3, 0.5),
        sparks(t, x, y, z, 6, 11 * sqrt3(k), 0.6, 0.1 * k, 1.6 * k),
        flat(t, x, groundAt2(x, z) + 0.1, z, 7 * k, 0.4, 16747066, 0.5, 1),
        chip(t, x, y, z, RR(-5, 5), RR(6, 11), RR(-5, 5), 6, 0.5 * k, 0.2 * k, 0.4 * k, groundAt2(x, z), 3813432, 0.9, 3));
    },
    quakes = [],
    quake = (t, x, z, p, len2 = 0.5) => {
      (quakes.push({ t, x, z, p, len: len2 }), quakes.length > 24 && quakes.shift());
    },
    burners = [],
    burner = (t, x, y, z, k, dur, id) => {
      (burners.push({ t, x, y, z, k, dur, id }), burners.length > 24 && burners.shift());
    },
    KINDS = {
      muzzle(t, x, y, z, k, e) {
        (D2 > 300 && R() < 0.5) ||
          (star(t, x, y, z, 0.5 + 1.15 * k, 0.085, e.tool === 'rail' ? 8379647 : 16752688, 0.6),
          k > 0.55 && D2 < 190 && lobe(t, x, y, z, WX * 0.4, 0.5, WZ * 0.4, 0.55, 0.14 * k, 0.5 * k, 0.5, 5, CREAM));
      },
      hit(t, x, y, z, k) {
        let n = D2 < 130 ? 3 : 2;
        for (let i = 0; i < n; i++) {
          let a = R() * 6.283;
          streak(t, x, y + 0.4, z, cos5(a) * 5, RR(3, 8), sin5(a) * 5, 0.26, 0.09, 1.1);
        }
        D2 < 210 && lobe(t, x, y + 0.1, z, 0, 0.5, 0, RR(0.45, 0.7), 0.12, 0.34 + 0.3 * min6(1, k), 0.5, 6, R() < 0.5 ? TAN : TAN2);
      },
      shell(t, x, y, z, k) {
        let g = groundAt2(x, z),
          q = sqrt3(k);
        (star(t, x, g + 0.8 * k, z, 2.6 * k, 0.12),
          flat(t, x, g + 0.1, z, 8.5 * k, 0.4, 16748608, 0.6, 1),
          flat(t, x, g + 0.08, z, 6 * k, 0.6, 15517596, 0.7, 2),
          fireball(t, x, g + 0.5 * k, z, 4, 1.15 * k, 1, 0.42));
        for (let i = 0; i < 6; i++) {
          let a = R() * 6.283,
            u = i / 6;
          lobe(
            t + u * 0.09,
            x,
            g + 0.2,
            z,
            cos5(a) * (1.5 - u) * k,
            (1.2 + 3.9 * u) * k,
            sin5(a) * (1.5 - u) * k,
            RR(1.1, 1.7),
            0.35 * k,
            (1.25 - 0.55 * u) * k,
            0.1,
            3.4,
            i % 2 ? EARTH : EARTH2,
          );
        }
        for (let i = 0; i < 7; i++) {
          let a = R() * 6.283,
            v = RR(1.5, 4.5) * q;
          chip(
            t,
            x,
            g + 0.4,
            z,
            cos5(a) * v,
            RR(6, 12.5) * q,
            sin5(a) * v,
            RR(4, 6),
            RR(0.2, 0.55) * k,
            RR(0.15, 0.35) * k,
            RR(0.2, 0.5) * k,
            g,
            i % 3 ? 8014902 : 5913140,
          );
        }
        (sparks(t, x, g + 0.4, z, 7, 13 * q, 0.42, 0.1 * k, 1.7 * k, 0.6),
          skirt(t, x, z, 7, 0.5 * k, 3.4 * k, 0.85 * k, 1.2),
          quake(t, x, z, 0.22 * k));
      },
      marine(t, x, y, z, k, e) {
        let g = groundAt2(x, z),
          d = e.dir;
        for (let i = 0; i < 4; i++) {
          let a = R() * 6.283;
          lobe(
            t,
            x,
            g + 0.4,
            z,
            cos5(a) * 1.1 + (d ? d.x : 0),
            RR(0.2, 1.2),
            sin5(a) * 1.1 + (d ? d.z : 0),
            RR(0.7, 1.1),
            0.25,
            RR(0.5, 0.8),
            0.4,
            4,
            i % 2 ? TAN : TAN2,
          );
        }
        for (let i = 0; i < 4; i++)
          chip(
            t,
            x,
            y,
            z,
            RR(-3, 3) + (d ? d.x * 3 : 0),
            RR(4, 8),
            RR(-3, 3) + (d ? d.z * 3 : 0),
            RR(4, 6),
            RR(0.2, 0.42),
            RR(0.12, 0.2),
            RR(0.18, 0.4),
            g,
            [14209736, 4867664, 13660204, 921e4][i],
          );
        sparks(t, x, y, z, 3, 7, 0.3, 0.07, 0.9);
      },
      vehicle(t, x, y, z, k, e) {
        let g = groundAt2(x, z),
          dx = e.dir ? e.dir.x : 0,
          dz = e.dir ? e.dir.z : 0,
          q = sqrt3(k);
        (star(t, x, y + 0.5 * k, z, 5.2 * k, 0.13),
          flat(t, x, g + 0.1, z, 14 * k, 0.6, 16742960, 0.55, 1),
          flat(t, x, g + 0.08, z, 11 * k, 0.75, 15716262, 0.75, 2),
          fireball(t, x, y + 0.2 * k, z, 11, 2.5 * k, 2.3, 0.72, 1, dx * 0.4, dz * 0.4));
        for (let i = 0; i < 6; i++)
          lobe(
            t + 0.12 + i * 0.13,
            x,
            y + 0.5 * k,
            z,
            RR(-1, 1) * k,
            (2.2 + i * 1.15) * k,
            RR(-1, 1) * k,
            RR(1.9, 2.7),
            0.8 * k,
            RR(1.35, 2) * k,
            1.5 * k,
            1.6,
            i % 2 ? SOOT : SOOT2,
            0.75 - 0.06 * i,
            1,
          );
        (skirt(t + 0.03, x, z, 11, 1.6 * k, 6.2 * k, 1.35 * k, 1.7), sparks(t, x, y, z, 17, 21 * q, 0.62, 0.15 * k, 2.9 * k, 0.3));
        for (let i = 0; i < 9; i++) {
          let a = R() * 6.283,
            v = RR(2.5, 8) * q,
            s = RR(0.35, 0.95) * k,
            up2 = RR(5.5, 13) * q;
          i < 4
            ? thrown(
                t,
                x,
                y,
                z,
                cos5(a) * v * 1.25 + dx * 3,
                up2,
                sin5(a) * v * 1.25 + dz * 3,
                s * 1.1,
                pick2([4865863, 8088156, 12145966]),
                1.1,
                D2 < 230 ? 11 : 5,
                1,
                0.85 * k,
              )
            : chip(
                t,
                x,
                y,
                z,
                cos5(a) * v + dx * 2,
                up2,
                sin5(a) * v + dz * 2,
                RR(5, 8),
                s,
                s * 0.3,
                s * RR(0.7, 1.3),
                g,
                pick2([4865863, 7035472, 3682104, 10510392]),
                0.5,
                1 + floor2(R() * 3),
              );
        }
        let n = 1 + (R() < 0.6 ? 1 : 0);
        for (let i = 0; i < n; i++)
          pop(t + RR(0.6, 0.95) + i * 0.75, x + RR(-1.4, 1.4) * k, y + RR(0, 1) * k, z + RR(-1.4, 1.4) * k, 0.75 * k * RR(0.8, 1.15));
        quake(t, x, z, 0.5 * k);
      },
      air(t, x, y, z, k, e) {
        let g = groundAt2(x, z),
          q = sqrt3(k),
          dx = e.dir ? e.dir.x : 0,
          dz = e.dir ? e.dir.z : 0;
        (star(t, x, y, z, 5 * k, 0.13),
          flat(t, x, g + 0.1, z, 13 * k, 0.5, 16748352, 0.4, 1),
          fireball(t, x, y, z, 10, 2.3 * k, 1.9, 0.65, 0.75),
          sparks(t, x, y, z, 16, 19 * q, 0.7, 0.14 * k, 2.6 * k, -0.4));
        for (let i = 0; i < 8; i++) {
          let a = R() * 6.283,
            v = RR(2, 7) * q;
          thrown(
            t,
            x,
            y,
            z,
            cos5(a) * v + dx * 3,
            RR(-1, 6) * q,
            sin5(a) * v + dz * 3,
            RR(0.4, 0.95) * k,
            pick2([4865863, 8088156, 3682104]),
            i < 5 ? 2.6 : 0,
            i < 5 ? 10 : 0,
            1,
            0.85 * k,
          );
        }
        (quake(t, x, z, 0.35 * k),
          skirt(t + 1.25, x + dx * 2, z + dz * 2, 8, 1 * k, 4 * k, 1.1 * k, 1.4),
          flat(t + 1.25, x + dx * 2, g + 0.08, z + dz * 2, 7 * k, 0.6, 15517596, 0.6, 2));
      },
      building(t, x, y, z, k, e) {
        let g = groundAt2(x, z),
          dx = e.dir ? e.dir.x : 0,
          dz = e.dir ? e.dir.z : 0,
          q = sqrt3(k);
        (star(t, x - dx * 3, g + 2, z - dz * 3, 4.2 * k, 0.13),
          flat(t, x, g + 0.1, z, 17 * k, 0.6, 16751184, 0.5, 1),
          flat(t + 0.05, x, g + 0.08, z, 14 * k, 0.9, 15716262, 0.55, 2),
          fireball(t, x - dx * 2, g + 2, z - dz * 2, 6, 2.1 * k, 2, 0.6),
          skirt(t + 0.05, x, z, 15, 3.4 * q, 9.5 * q, 2.5 * q, 3.4, 1.7, [TAN, TAN2, TAN, EARTH], 0.1));
        for (let i = 0; i < 13; i++) {
          let a = R() * 6.283,
            u = i / 13,
            d = RR(1, 5) * q;
          lobe(
            t + 0.35 + u * 1.15,
            x + cos5(a) * 2 * q,
            g + 1,
            z + sin5(a) * 2 * q,
            cos5(a) * d + dx * 2,
            (1.2 + 5.5 * u) * q,
            sin5(a) * d + dz * 2,
            RR(3.2, 5),
            1.1 * q,
            RR(2.1, 3.4) * q,
            0.75,
            1.3,
            i % 4 === 3 ? SOOT3 : pick2([TAN, TAN2, EARTH]),
            0,
            i % 3 === 0 ? 0.7 : 0,
          );
        }
        for (let i = 0; i < 5; i++) {
          let a = R() * 6.283;
          lobe(
            t + 0.5 + i * 0.42,
            x + cos5(a) * 3.4 * q,
            g + 1.2,
            z + sin5(a) * 3.4 * q,
            RR(-1, 1),
            2.6 * q,
            RR(-1, 1),
            RR(1.3, 1.9),
            0.7 * q,
            1.7 * q,
            1.2,
            2.2,
            SOOT,
            0.95,
            1,
          );
        }
        sparks(t + 0.05, x, g + 3, z, 14, 17 * q, 0.7, 0.14 * q, 2.4 * q);
        for (let i = 0; i < 12; i++) {
          let a = R() * 6.283,
            v = RR(3, 9.5) * q,
            s = RR(0.3, 0.9) * q,
            c = pick2([10115644, 8014394, 13610634, 4997192]);
          i < 4
            ? thrown(t + 0.05, x, g + 3, z, cos5(a) * v + dx * 3, RR(6, 12) * q, sin5(a) * v + dz * 3, s, c, 0, 4, 0, 0.9 * q)
            : chip(
                t + R() * 0.5,
                x,
                g + 3,
                z,
                cos5(a) * v + dx * 3,
                RR(3, 10) * q,
                sin5(a) * v + dz * 3,
                RR(5, 8),
                s,
                s * 0.45,
                s * RR(0.7, 1.4),
                g,
                c,
                0,
                1 + floor2(R() * 3),
              );
        }
        (api.scar({ x, z }, 7.5 * q, e.seed),
          burner(t + 0.8, x + RR(-2, 2), g + 0.6, z + RR(-2, 2), 1.05 * q, 26, e.seed + 31),
          burner(t + 1.4, x + RR(-5, 5), g + 0.4, z + RR(-5, 5), 0.6 * q, 15, e.seed + 77),
          quake(t, x, z, 0.8 * k, 0.9));
      },
      fuel(t, x, y, z, k, e) {
        let g = groundAt2(x, z),
          q = 6.2 * sqrt3(k);
        (star(t, x, g + 3, z, 1.5 * q, 0.15),
          flat(t, x, g + 0.12, z, 4.6 * q, 1.3, 16742960, 0.6, 1),
          flat(t, x, g + 0.08, z, 3.6 * q, 1.3, 15913899, 0.8, 2));
        for (let i = 0; i < 13; i++) {
          let a = i * 2.4 + R() * 0.5,
            e2 = RR(0, 0.75),
            d = RR(0.55, 1.05) * q;
          lobe(
            t + R() * 0.06,
            x,
            g + 2,
            z,
            cos5(a) * d * sqrt3(1 - e2 * e2),
            e2 * d,
            sin5(a) * d * sqrt3(1 - e2 * e2),
            RR(1.7, 2.6),
            0.2 * q,
            RR(0.36, 0.52) * q,
            0.6,
            4,
            pick2([SOOT, SOOT2]),
            RR(0.85, 1.25),
            1,
          );
        }
        for (let i = 0; i < 13; i++) {
          let a = ((i + R() * 0.6) / 13) * 6.283,
            d = RR(0.85, 1.1) * q;
          lobe(
            t + 0.1 + R() * 0.1,
            x,
            g + 3,
            z,
            cos5(a) * d,
            RR(1.45, 1.75) * q,
            sin5(a) * d,
            RR(5, 6.8),
            0.24 * q,
            RR(0.44, 0.6) * q,
            1.15,
            0.95,
            pick2([SOOT, SOOT, SOOT2, SOOT3]),
            RR(1.9, 2.7),
            1,
          );
        }
        for (let i = 0; i < 8; i++) {
          let a = R() * 6.283,
            d = RR(0.1, 0.6) * q;
          lobe(
            t + 0.08 + R() * 0.12,
            x,
            g + 3,
            z,
            cos5(a) * d,
            RR(1.95, 2.45) * q,
            sin5(a) * d,
            RR(5, 6.6),
            0.26 * q,
            RR(0.5, 0.66) * q,
            1.25,
            1,
            pick2([SOOT, SOOT2]),
            RR(1.7, 2.5),
            1,
          );
        }
        for (let i = 0; i < 11; i++)
          lobe(
            t + 0.25 + i * 0.17,
            x + RR(-1, 1),
            g + 1.5,
            z + RR(-1, 1),
            RR(-0.12, 0.12) * q,
            RR(0.5, 1.5) * q,
            RR(-0.12, 0.12) * q,
            RR(2.6, 3.8),
            0.2 * q,
            RR(0.27, 0.36) * q,
            1.5,
            1.3,
            i % 2 ? SOOT : SOOT2,
            RR(1, 1.5),
            1,
          );
        (skirt(t + 0.05, x, z, 18, 0.5 * q, 2 * q, 0.33 * q, 2.7, 2), sparks(t, x, g + 3, z, 30, 30, 0.9, 0.22, 4.4, 0.3));
        for (let i = 0; i < 15; i++) {
          let a = ((i + R()) / 15) * 6.283,
            v = RR(4, 11.5);
          thrown(
            t + 0.04,
            x,
            g + 3,
            z,
            cos5(a) * v,
            RR(7, 14.5),
            sin5(a) * v,
            RR(0.45, 1),
            pick2([4865863, 8088156, 3682104]),
            3.4,
            D2 < 230 ? 9 : 5,
            1,
            1.4,
          );
        }
        let o = R() * 6;
        for (let i = 0; i < 3; i++) {
          let a = o + i * 2.1;
          (pop(t + 0.9 + i * 0.8 + R() * 0.3, x + cos5(a) * 0.5 * q, g + 1.5, z + sin5(a) * 0.5 * q, 1.7),
            burner(
              t + 1.6 + i * 0.3,
              x + cos5(a) * RR(0.55, 0.9) * q,
              g + 0.4,
              z + sin5(a) * RR(0.55, 0.9) * q,
              RR(0.7, 1),
              24 + i * 4,
              e.seed + i * 13,
            ));
        }
        (burner(t + 1.2, x, g + 0.8, z, 3.7 * sqrt3(k / 1.9), 46, e.seed + 5),
          api.scar({ x, z }, 1.35 * q, e.seed),
          quake(t, x, z, 1.2, 1.3));
      },
      beacon(t, x, y, z, k) {
        (star(t, x, y, z, 4 * k, 0.14),
          flat(t, x, groundAt2(x, z) + 0.1, z, 13 * k, 0.6, 16748352, 0.5, 1),
          fireball(t, x, y, z, 9, 2.3 * k, 2.2, 0.8),
          sparks(t, x, y, z, 12, 20, 0.7, 0.17 * k, 2.8 * k, -0.1),
          skirt(t, x, z, 6, 2 * k, 5 * k, 1.2 * k, 1.6));
        for (let i = 0; i < 4; i++) {
          let a = R() * 6.283,
            v = RR(3, 9);
          thrown(t, x, y, z, cos5(a) * v, RR(4, 11), sin5(a) * v, RR(0.4, 0.9) * k, pick2([4865863, 8088156]), 1.4, 4, 1, 0.7 * k);
        }
        quake(t, x, z, 0.6);
      },
    };
  function smoulder(x, y, z, k, burn, id, age) {
    (wrecks++, (k *= 1 + 0.45 * sat3((D2 - 180) / 180)));
    let near2 = D2 < 125,
      room = max6(3, floor2(230 / max6(1, crowd))),
      n = burn > 0.02 ? min6(room, near2 ? 11 : D2 < 210 ? 9 : 6) : min6(room, D2 < 210 ? 4 : 2),
      P2 = burn > 0.02 ? 4.2 : 4.6,
      kk = k * (0.36 + 0.64 * burn),
      wide = 0.35 + 0.65 * burn;
    for (let j = 0; j < n; j++) {
      let f2 = now / P2 + j / n + hash(id * 1.7 + j) * 0.07,
        u = floor2(f2),
        h = hash(u * 3.7 + j * 11.3 + id),
        h2 = hash(h * 91.7 + j);
      (f2 - u) * P2 > age ||
        lobes.now(
          x + (h - 0.5) * k * wide,
          y + 0.5 * k,
          z + (h2 - 0.5) * k * wide,
          now - (f2 - u) * P2,
          (h2 - 0.5) * 3.2 * k * wide,
          (1.2 + 1.2 * h) * kk,
          (hash(h2 * 37) - 0.5) * 3.2 * k * wide,
          P2,
          0.66 * kk,
          (1.2 + 1.2 * h * h2 + 0.6 * h) * kk,
          (2.4 + 0.7 * h2) * kk,
          0.7,
          burn > 0.3 ? (h < 0.6 ? SOOT : SOOT2) : h < 0.5 ? SOOT3 : GREY,
          0,
          burn,
        );
    }
    if (burn <= 0.02) return;
    let m = near2 && crowd < 16 ? 4 : D2 < 210 && crowd < 30 ? 3 : 2,
      kb = k * (0.45 + 0.55 * burn);
    for (let j = 0; j < m; j++) {
      let f2 = now / 0.85 + j / m + id * 0.13,
        u = floor2(f2),
        h = hash(u * 5.1 + j * 7.7 + id),
        h2 = hash(h * 57.3 + j);
      lobes.now(
        x + (h - 0.5) * 1.9 * k,
        y + 0.15 * k,
        z + (h2 - 0.5) * 1.9 * k,
        now - (f2 - u) * 0.85,
        0,
        0.7 * kb,
        0,
        0.85,
        (0.6 + 0.35 * h2) * kb,
        0.8 * kb,
        2.6 * kb,
        3,
        SOOT2,
        1.5,
        1,
      );
    }
    if (D2 < 210)
      for (let j = 0; j < 3; j++) {
        let f2 = now / 1.5 + j / 3 + id * 0.31,
          u = floor2(f2),
          h = hash(u * 2.3 + j * 3.3 + id);
        streaks.now(
          x + (h - 0.5) * 2 * k,
          y + k,
          z + (hash(h * 33) - 0.5) * 2 * k,
          now - (f2 - u) * 1.5,
          WX * 2 + (h - 0.5) * 3,
          3.5 + 2 * h,
          WZ * 2 + (hash(h * 71) - 0.5) * 3,
          1.5,
          0.13 * k,
          0,
          0,
          2,
          16754748,
          0,
          0,
          0,
        );
      }
    flats.now(
      x,
      groundAt2(x, z) + 0.1,
      z,
      now,
      6 * k,
      6 * k,
      0,
      1,
      16742960,
      0.36 * burn * (0.9 + 0.1 * sin5(now * 4 + id)),
      1,
      0,
      0,
      0,
      0,
      0,
    );
  }
  let seen = new Map(),
    api = {
      begin(t, cam, look2) {
        if (((now = t), (clock.value = t), look2 && ((D2 = look2.d), (LX2 = -look2.y), (LZ2 = -look2.x)), cam)) {
          let e = cam.matrixWorld.elements;
          (back.set(e[8], e[9], e[10]), sunV.value.copy(sun).transformDirection(cam.matrixWorldInverse), upV.value.set(e[1], e[5], e[9]));
        }
        for (let p of [lobes, veil, chips2, streaks, flats]) p.begin(t);
        ((full = lobes.n > 330), (crowd = wrecks), (wrecks = 0));
        for (let i = 0; i < SLOTS; i++) slots[i] && t - slots[i].t > LAST && (slots[i] = null);
        for (let i = burners.length - 1; i >= 0; i--) {
          let b = burners[i],
            a = t - b.t;
          if (a > b.dur + 8) {
            burners.splice(i, 1);
            continue;
          }
          a < 0 || hypot3(b.x - LX2, b.z - LZ2) > D2 * 0.95 + 12 || api.fire(b.x, b.y, b.z, b.k, a, b.dur, b.id);
        }
      },
      end() {
        (lobes.flush(gl, gls), veil.flush(gv), chips2.flush(gc), streaks.flush(gs), flats.flush(gf), relist());
      },
      burst(e) {
        let f2 = KINDS[e.kind];
        f2 &&
          ((S =
            (Math.imul((e.seed | 0) + 7, 2654435761) ^ Math.imul(floor2(e.t * 60) + 3, 40503) ^ floor2((e.p.x * 13 + e.p.z * 7) * 4)) >>>
            0),
          R(),
          R(),
          (dense = e.kind === 'fuel'),
          f2(e.t, e.p.x, e.p.y, e.p.z, e.k, e));
      },
      shatter({ geometry, matrix, t, dir, k = 1, seed = 0 }) {
        let n = min6(VERTS, geometry.attributes.position.count),
          P2 = geometry.attributes.position.array,
          i = slots.indexOf(null);
        if (i < 0) {
          i = 0;
          for (let j = 1; j < SLOTS; j++) slots[j].t < slots[i].t && (i = j);
        }
        let v0 = i * VERTS,
          o = v0 * 3,
          pieces = geometry.userData.pieces || [[0, n, 0]],
          runs = [],
          N3 = geometry.attributes.normal.array,
          C3 = geometry.attributes.color.array,
          tail = n;
        (vp.set(P2.subarray(0, n * 3), o),
          vn2.set(geometry.attributes.normal.array.subarray(0, n * 3), o),
          vc.set(geometry.attributes.color.array.subarray(0, n * 3), o));
        let id = 0,
          top = 1,
          wx0 = 1e9,
          wx1 = -1e9,
          wz0 = 1e9,
          wz1 = -1e9,
          lo = [0, 0, 0],
          hi = [0, 0, 0],
          store2 = (small) => {
            let q = (i * 2 * PARTS + id) * 4,
              w = ((i * 2 + 1) * PARTS + id) * 4,
              ex = hi[0] - lo[0],
              ey = hi[1] - lo[1],
              ez = hi[2] - lo[2],
              m2 = min6(ex, ey, ez);
            ((pt[q] = (lo[0] + hi[0]) / 2),
              (pt[q + 1] = (lo[1] + hi[1]) / 2),
              (pt[q + 2] = (lo[2] + hi[2]) / 2),
              (pt[w] = m2 / 2),
              (pt[w + 1] = max6(ex, ey, ez)),
              (pt[w + 2] = ey <= m2 * 1.35 ? 1 : ex === m2 ? 0 : 2),
              (pt[w + 3] = small ? 1 : 0),
              id++);
          },
          wide = (s, e) => {
            ((lo[0] = lo[1] = lo[2] = 1e9), (hi[0] = hi[1] = hi[2] = -1e9));
            for (let v = s * 3, z = e * 3; v < z; v += 3) {
              let x = P2[v],
                y = P2[v + 1],
                w = P2[v + 2];
              (x < lo[0] && (lo[0] = x),
                x > hi[0] && (hi[0] = x),
                y < lo[1] && (lo[1] = y),
                y > hi[1] && (hi[1] = y),
                w < lo[2] && (lo[2] = w),
                w > hi[2] && (hi[2] = w));
            }
          },
          boxy = (f2, c) => {
            for (let v = f2 * 3, e = (f2 + c) * 3; v < e; v++) {
              let r2 = v % 3,
                q = P2[v];
              if (q - lo[r2] > 0.02 && hi[r2] - q > 0.02) return !1;
            }
            return !0;
          };
        for (let [f2, c, small] of pieces) {
          if (f2 + c > n || id >= PARTS - 20) break;
          (wide(f2, f2 + c),
            runs.push([f2, c, small]),
            (top = max6(top, hi[1])),
            (wx0 = min6(wx0, lo[0])),
            (wx1 = max6(wx1, hi[0])),
            (wz0 = min6(wz0, lo[2])),
            (wz1 = max6(wz1, hi[2])));
          let ex = hi[0] - lo[0],
            ey = hi[1] - lo[1],
            ez = hi[2] - lo[2];
          if (c === 36 && max6(ex, ey, ez) > 5.5 && boxy(f2, c)) {
            let L0 = lo.slice(),
              E = [ex, ey, ez],
              cut = E.map((e) => {
                let m2 = min6(4, max6(1, Math.round(e / 4))),
                  o2 = [0];
                for (let j = 1; j < m2; j++) o2.push((j + (hash(id * 3.1 + j * 7.3 + e) - 0.5) * 0.5) / m2);
                return (o2.push(1), o2);
              }),
              first = !0;
            for (let a = 0; a < cut[0].length - 1; a++)
              for (let b = 0; b < cut[1].length - 1; b++)
                for (let d = 0; d < cut[2].length - 1; d++) {
                  let w = first ? v0 + f2 : v0 + tail;
                  if (!first) {
                    if (tail + 36 > VERTS || id >= PARTS - 20) continue;
                    ((tail += 36), runs.push([w - v0, 36, small]));
                  }
                  first = !1;
                  let A = [cut[0][a], cut[1][b], cut[2][d]],
                    Z = [cut[0][a + 1], cut[1][b + 1], cut[2][d + 1]];
                  for (let v = 0; v < 36; v++)
                    for (let r2 = 0; r2 < 3; r2++) {
                      let u = E[r2] > 1e-4 ? (P2[(f2 + v) * 3 + r2] - L0[r2]) / E[r2] : 0,
                        q = (w + v) * 3 + r2;
                      ((vp[q] = L0[r2] + E[r2] * (A[r2] + (Z[r2] - A[r2]) * u)),
                        (vn2[q] = N3[(f2 + v) * 3 + r2]),
                        (vc[q] = C3[(f2 + v) * 3 + r2]));
                    }
                  for (let r2 = 0; r2 < 3; r2++) ((lo[r2] = L0[r2] + E[r2] * A[r2]), (hi[r2] = L0[r2] + E[r2] * Z[r2]));
                  (vi.fill(i * PARTS + id, w, w + 36), store2(small));
                }
            continue;
          }
          if (c > 72 && max6(ex, ey, ez) > 4.2 && !small) {
            let cx3 = (lo[0] + hi[0]) / 2,
              cz2 = (lo[2] + hi[2]) / 2,
              cy2 = lo[1] + ey * 0.55,
              ns = max6(ex, ez) > 9 ? 6 : 4,
              two = ey > 3.5 ? 2 : 1,
              B = Array.from({ length: ns * two }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9, 0]),
              key = new Uint8Array(c / 3);
            for (let a = 0; a < c; a += 3) {
              let v = (f2 + a) * 3,
                mx = (P2[v] + P2[v + 3] + P2[v + 6]) / 3 - cx3,
                my = (P2[v + 1] + P2[v + 4] + P2[v + 7]) / 3,
                mz = (P2[v + 2] + P2[v + 5] + P2[v + 8]) / 3 - cz2,
                b = min6(ns - 1, floor2((Math.atan2(mz, mx) / (2 * PI5) + 0.5) * ns)) + (two > 1 && my > cy2 ? ns : 0),
                w = B[b];
              ((key[a / 3] = b), w[6]++);
              for (let j = 0; j < 9; j++) {
                let x = P2[v + j],
                  r2 = j % 3;
                (x < w[r2] && (w[r2] = x), x > w[r2 + 3] && (w[r2 + 3] = x));
              }
            }
            let at = [];
            for (let w of B)
              (at.push(id),
                w[6] && ((lo[0] = w[0]), (lo[1] = w[1]), (lo[2] = w[2]), (hi[0] = w[3]), (hi[1] = w[4]), (hi[2] = w[5]), store2(0)));
            for (let a = 0; a < c; a += 3) {
              let q = v0 + f2 + a;
              vi[q] = vi[q + 1] = vi[q + 2] = i * PARTS + at[key[a / 3]];
            }
          } else (vi.fill(i * PARTS + id, v0 + f2, v0 + f2 + c), store2(small));
        }
        for (let [b, s] of [
          [AT[0], 3],
          [AT[1], 3],
          [AT[2], 3],
          [AT[3], 1],
        ])
          (b.addUpdateRange(v0 * s, tail * s), (b.needsUpdate = !0));
        partTex.needsUpdate = !0;
        let m = matrix.elements,
          gy = groundAt2(m[12], m[14]);
        (su.slotM.value[i].copy(matrix),
          su.slotA.value[i].set(t, k, gy, (seed * 7.31) % 50),
          su.slotD.value[i].set(dir ? dir.x : 0, 0, dir ? dir.z : 0, max6(2, top)),
          (slots[i] = { t, runs, no: ++cast }),
          (S = (seed * 7919 + 13) >>> 0),
          R());
        let hx = (wx1 - wx0) / 2,
          hz = (wz1 - wz0) / 2,
          cx2 = (wx0 + wx1) / 2,
          cz = (wz0 + wz1) / 2,
          N2 = min6(16, 6 + floor2((hx + hz) * 0.7)),
          big = min6(2.4, 0.9 + top * 0.05 + (hx + hz) * 0.05);
        for (let j = 0; j < N2; j++) {
          let a = ((j + R() * 0.7) / N2) * 2 * PI5,
            lx = cx2 + cos5(a) * hx * 0.95,
            lz = cz + sin5(a) * hz * 0.95,
            x = m[0] * lx + m[8] * lz + m[12],
            z = m[2] * lx + m[10] * lz + m[14],
            ox = x - m[12],
            oz = z - m[14],
            l = hypot3(ox, oz) || 1,
            d = RR(3, 6.5) * k;
          if (
            ((ox /= l),
            (oz /= l),
            lobe(
              t + 0.03 + R() * 0.3,
              x,
              gy + 0.4,
              z,
              ox * d,
              RR(0.2, 1),
              oz * d,
              RR(2.2, 3.6),
              big * 0.45,
              big * RR(0.95, 1.5),
              0.35,
              1.8,
              pick2([TAN, TAN2, EARTH]),
            ),
            R() < 0.55)
          )
            continue;
          let y = gy + RR(0.15, 0.6) * min6(top, 14),
            f2 = RR(2.2, 4.8) * sqrt3(k),
            t1 = t + R() * 0.25,
            q = big * RR(0.8, 1.35);
          for (let w = 0; w < 3; w++)
            lobe(
              t1 + w * 0.05,
              x - ox,
              y,
              z - oz,
              ox * f2 * (1 - w * 0.22) + (w ? RR(-1, 1) * q : 0),
              RR(0.3, 1) + w * q * 0.55,
              oz * f2 * (1 - w * 0.22) + (w ? RR(-1, 1) * q : 0),
              RR(1.2, 2),
              0.4 * q,
              q * (1 - w * 0.2),
              1,
              4.5,
              pick2([SOOT, SOOT2, SOOT3]),
              RR(0.6, 1),
              0.8,
            );
        }
        for (let j = 0; j < 5; j++)
          lobe(
            t + 0.3 + R() * 0.5,
            m[12] + RR(-0.4, 0.4) * hx,
            gy + top * RR(0.3, 0.6),
            m[14] + RR(-0.4, 0.4) * hz,
            RR(-2, 2),
            RR(2, 5),
            RR(-2, 2),
            RR(1.8, 2.6),
            0.5 * big,
            big * RR(1.1, 1.7),
            1.3,
            2.5,
            pick2([SOOT, SOOT2]),
            RR(0.7, 1.1),
            0.9,
          );
      },
      fire(x, y, z, k, age, dur, id) {
        let burn = (1 - sat3((age - dur * 0.72) / (dur * 0.36))) * sat3(age * 2.5);
        smoulder(x, y, z, k, burn, id, age);
      },
      wreck(p, k, age, id) {
        age <= 0 || api.fire(p.x, p.y, p.z, k, age, 30, id);
      },
      smoke(p, r2, age, life) {
        if (age < 0 || age >= life) return;
        let u = age / 0.5,
          pop2 = u >= 1 ? 1 : 1 - (1 - u) ** 3 * (1 + 1.2 * u),
          out2 = sat3((life - age) / min6(3.5, life * 0.3)),
          n = min6(30, floor2(9 + r2 * 1.5)),
          id = p.x * 0.71 + p.z * 0.37,
          L = [];
        for (let i = 0; i < n; i++) {
          let h = hash(id + i * 1.31),
            h2 = hash(id + i * 2.17 + 4),
            q = sqrt3((i + 0.5) / n),
            a = i * 2.39996 + id + age * 0.035 * (h - 0.3),
            d = q * r2 * 0.86 * pop2,
            s = r2 * (0.24 + 0.13 * h) * (1.12 - 0.3 * q) * pop2 * (0.82 + 0.05 * sin5(age * 0.8 + i * 2.1)) * (0.7 + 0.3 * out2),
            x = p.x + cos5(a) * d + WX * age * 0.12,
            z = p.z + sin5(a) * d + WZ * age * 0.12,
            y = p.y + s * 0.45 + (1 - q * q) * r2 * 0.2 * pop2 * (0.5 + h2);
          s > 0.05 && out2 * 1.5 > h * 0.45 + 0.05 && L.push([x * back.x + y * back.y + z * back.z, x, y, z, s, i]);
        }
        L.sort((a, b) => b[0] - a[0]);
        for (let [, x, y, z, s, i] of L)
          veil.now(
            x,
            y,
            z,
            now - min6(age, 2),
            0,
            0,
            0,
            1e4,
            s / 1,
            s,
            0,
            1,
            i % 3 ? 14471620 : 13616057,
            0,
            i * 1.7 + (id % 9),
            0.72 * sat3(out2 * 1.5 - hash(id + i * 1.31) * 0.45),
          );
        flats.now(p.x - 1.2, p.y + 0.1, p.z - 1, now, r2 * 1.12 * pop2, r2 * 1.12 * pop2, 0, 1, 3810360, 0.34 * out2, 0, 0, 0, 0, 0, 0);
      },
      dust(p, age, seed, k = 1, life = 1.27) {
        let l = seen.get(seed),
          gap = D2 > 190 ? 0.6 : 0.3;
        if ((l !== void 0 && now >= l && now - l < gap) || full) return;
        seen.set(seed, now);
        let h = hash(seed + now * 3.1),
          h2 = hash(seed * 1.7 + now);
        lobes.add(
          p.x + (h - 0.5) * k,
          p.y + 0.1,
          p.z + (h2 - 0.5) * k,
          now,
          WX * 0.5 + (h - 0.5) * 1.6 * k,
          0.3,
          WZ * 0.5 + (h2 - 0.5) * 1.6 * k,
          life * (0.9 + 0.5 * h),
          0.35 * k,
          (1.1 + 0.7 * h2) * k,
          0.35,
          3,
          h < 0.5 ? TAN2 : 14926748,
          0,
          h * 40,
          0,
        );
      },
      blob(p, sx, sz, opacity) {
        opacity > 0.03 &&
          flats.now(p.x, p.y + 0.02, p.z, now, sx * 1.15, sz * 1.15, 0, 1, 3808812, min6(0.5, opacity) * 0.75, 0, 0, 0, 0, 0, 0);
      },
      scar(p, r2, seed) {
        for (let i2 = min6(SCARS, scarN) - 1; i2 >= 0; i2--) {
          let o = burnt[i2];
          if (o[2] >= r2 * 0.8 && hypot3(o[0] - p.x, o[1] - p.z) < o[2] * 0.55) return;
        }
        burnt[scarN % SCARS] = [p.x, p.z, r2];
        let i = scarN++ % SCARS,
          a = hash(seed * 0.37 + 1.1) * 6.283,
          c = cos5(a),
          s = sin5(a),
          q = 0.82 + 0.4 * hash(seed * 0.71 + 3);
        for (let y = 0, v = i * 9; y < 3; y++)
          for (let x = 0; x < 3; x++, v++) {
            let u = (x - 1) * 1.15,
              w = (y - 1) * 1.15,
              lx = u * r2 * q,
              lz = (w * r2) / q,
              X = p.x + lx * c - lz * s,
              Z = p.z + lx * s + lz * c;
            ((sp[v * 3] = X),
              (sp[v * 3 + 1] = groundAt2(X, Z) + 0.07),
              (sp[v * 3 + 2] = Z),
              (sk[v * 4] = u),
              (sk[v * 4 + 1] = w),
              (sk[v * 4 + 2] = abs3(seed % 97) + 0.37),
              (sk[v * 4 + 3] = 1));
          }
        (spA.addUpdateRange(i * 27, 27),
          skA.addUpdateRange(i * 36, 36),
          (spA.needsUpdate = skA.needsUpdate = !0),
          gm.setDrawRange(0, min6(SCARS, scarN) * 24));
      },
      shake() {
        let v = 0;
        for (let i = quakes.length - 1; i >= 0; i--) {
          let q = quakes[i],
            a = now - q.t;
          if (a > q.len * 4 || a < -1) {
            quakes.splice(i, 1);
            continue;
          }
          a >= 0 && (v += q.p * exp((-a / q.len) * 2.2) * sat3(1.25 - hypot3(q.x - LX2, q.z - LZ2) / D2) * min6(1, 150 / D2));
        }
        return min6(1.2, v);
      },
      clear() {
        for (let p of [lobes, veil, chips2, streaks, flats]) (p.clear(), p.buf.clearUpdateRanges());
        (slots.fill(null), (burners.length = quakes.length = 0), seen.clear(), (scarN = 0), gm.setDrawRange(0, 0), relist());
      },
      calls: 10,
      get load() {
        return {
          lobes: lobes.m,
          veil: veil.m,
          chips: chips2.m,
          streaks: streaks.m,
          flats: flats.m,
          falling: slots.filter(Boolean).length,
          tris:
            lobes.m * 58 +
            veil.m * 56 +
            chips2.m * 24 +
            streaks.m * 2 +
            flats.m * 2 +
            gm.drawRange.count / 3 +
            (g1.drawRange.count + g2.drawRange.count) / 3,
        };
      },
    };
  {
    let g = new BoxGeometry(9, 9, 9).toNonIndexed(),
      b = new SphereGeometry(6, 24, 16).toNonIndexed(),
      m = new Matrix4();
    for (let q of [g, b]) q.setAttribute('color', q.attributes.normal);
    for (let i = 0; i < 24; i++) api.shatter({ geometry: i % 2 ? g : b, matrix: m, t: 0, dir: null, k: 1, seed: i });
    api.clear();
    for (let a of AT) a.clearUpdateRanges();
    (g.dispose(), b.dispose());
  }
  return api;
}
