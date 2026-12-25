/* ---------- the sky ----------
   Clouds, planets and their rings are worked out once per sector on the graphics chip and kept as pictures, so playing costs one texture read.
   Everything is noise in three dimensions, so there is no seam and no pinch at the poles. Dark tones are stored as square roots and grain is
   added at the last moment, per screen dot, so slow gradients neither band nor weave. */
var SKYN=['float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}',
  'float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}',
  'float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p.yzx*2.03+vec3(1.7,9.2,4.3);a*=.5;}return s;}'].join('\n');
var skySun={value:new THREE.Vector3(0.6,0.5,0.4)};
function skyBake(w,h,body){
  var rt=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false,minFilter:THREE.LinearFilter}),sc=new THREE.Scene(),g=new THREE.BufferGeometry(),
    m=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'precision highp float;varying vec2 u;\n'+SKYN+'\nvoid main(){float aa=(u.x-.5)*6.2831853,bb=u.y*3.1415927;vec3 d=vec3(sin(bb)*cos(aa),cos(bb),sin(bb)*sin(aa)),c=vec3(0.);\n'+body+'\ngl_FragColor=vec4(sqrt(clamp(c,0.,1.)),1.);}'});
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));var q=new THREE.Mesh(g,m);q.frustumCulled=false;sc.add(q);
  rt.texture.wrapS=THREE.RepeatWrapping;var sa=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(rt);renderer.render(sc,new THREE.Camera());renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=sa;m.dispose();g.dispose();return rt.texture;
}
var SKYQ=[
  /* deep blue with rust-coloured dust drifting across it */
  {s:'3.1,7.7,1.9',b:'.22,.93,-.28,.42',c:['.004,.007,.022','.014,.040,.125','.22,.095,.060','.85,.50,.30']},
  /* black-green water, with a pale shoal of light */
  {s:'11.4,2.2,6.1',b:'-.30,.90,.25,.40',c:['.001,.010,.015','.004,.060,.078','.030,.215,.205','.45,.85,.75']},
  /* smoke, lit from below by something burning */
  {s:'5.5,13.8,8.3',b:'.15,.95,.20,.36',c:['.014,.003,.006','.095,.012,.028','.42,.070,.026','1.,.46,.16']}
];
function skyPaint(sec){
  if(wlSkyT[sec])return wlSkyT[sec];var q=SKYQ[sec],v=function(i){return 'vec3('+q.c[i]+')';};
  return wlSkyT[sec]=skyBake(2048,1024,['vec3 S=vec3('+q.s+'),w=d*1.7;vec4 B=vec4('+q.b+');float q=fbm(w+S);vec3 w2=w+1.5*vec3(q,fbm(w+S+5.2),fbm(w+S+9.1));',
    'float r=fbm(w2*1.25+S),b=dot(d,B.xyz)+B.w+(q-.5)*1.1,band=exp(-b*b*4.5),cl=smoothstep(.40,.74,r)*band,ln=smoothstep(.44,.66,fbm(w2*2.3+S+20.));',
    'float fil=1.-abs(2.*fbm(w2*2.6+S+33.)-1.);fil=pow(fil,7.);',
    'c='+v(0)+'*(.7+.6*fbm(d*3.+S))+'+v(1)+'*band*(.25+1.1*r)+'+v(2)+'*cl*(.45+.9*fil)+'+v(3)+'*pow(cl,3.)*fil*.75;c*=1.-.82*ln*band;'].join('\n'));
}
/* planets: lit by the same sun as the rocks, with a soft edge to the night, a bright rim of air and, for the first, rings that cast a shadow */
function skyPlanet(R,tex,air,o){
  o=o||{};var g=o.geo||new THREE.SphereGeometry(R,48,28),G=new THREE.Group(),col=new THREE.Color(air),rn=o.ring||[0,0];
  G.add(new THREE.Mesh(g,new THREE.ShaderMaterial({toneMapped:false,fog:false,uniforms:{T:{value:tex},s:skySun,a:{value:col},e:{value:o.glow||0},rg:{value:new THREE.Vector2(rn[0],rn[1])},rN:{value:new THREE.Vector3(0,1,0)}},
    vertexShader:'varying vec3 p,n,v,wn;void main(){p=position;wn=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);n=mat3(modelMatrix)*position;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:['varying vec3 p,n,v,wn;uniform sampler2D T;uniform vec3 s,a,rN;uniform float e;uniform vec2 rg;uniform mat4 modelMatrix;',
      'void main(){vec3 d=normalize(p);vec2 u=vec2(atan(d.z,d.x)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.1415927);vec3 c=texture2D(T,u).rgb;c*=c;vec3 N=normalize(wn);float l=dot(N,s),day=smoothstep(-.10,.55,l),f=1.-max(dot(N,v),0.);',
      ' if(rg.y>0.){vec3 up=normalize(mat3(modelMatrix)*rN);float k=-dot(n,up)/dot(s,up);if(k>0.){float q=length(n+s*k);float z=smoothstep(rg.x,rg.x*1.04,q)*(1.-smoothstep(rg.y*.96,rg.y,q));day*=1.-.72*z*(.6+.4*sin(q*1.7));}}',
      ' vec3 o=c*day*1.35;o+=c*a*.035;o+=c*vec3(1.,.45,.2)*.35*smoothstep(-.12,.02,l)*(1.-smoothstep(.02,.28,l));',
      e_(),
      ' o=mix(o,a*(.12+1.1*day),pow(f,3.2)*.85*smoothstep(-.35,.4,l));gl_FragColor=vec4(o,1.);}'].join('\n')})));
  function e_(){return ' if(e>0.)o+=max(c-vec3(.16,.05,.05),0.)*vec3(1.6,.9,.6)*e;';}
  if(!o.noair)G.add(new THREE.Mesh(new THREE.SphereGeometry(R*1.09,40,20),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.BackSide,uniforms:{a:{value:col},s:skySun},
    vertexShader:'varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 n,v;uniform vec3 a,s;void main(){vec3 N=normalize(n);float f=clamp(dot(N,normalize(v)),0.,1.);f=pow(f*2.4,3.);f=min(f,1.2);gl_FragColor=vec4(a*f*.62*smoothstep(-.45,.55,dot(N,s)),1.);}'})));
  return G;
}
var sky=new THREE.Group(),wlDome=null,wlSkyG=[null,null,null],wlSkyT=[null,null,null],skyRings=null;scene.add(sky);
(function(){
  wlDome=new THREE.Mesh(new THREE.SphereGeometry(400,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,toneMapped:false,fog:false,uniforms:{T:{value:null}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;uniform sampler2D T;void main(){vec3 q=normalize(d);vec3 c=texture2D(T,vec2(atan(q.z,q.x)/6.2831853+.5,acos(clamp(q.y,-1.,1.))/3.1415927)).rgb;c*=c;float g=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));c=c/(c+.75)*1.55;gl_FragColor=vec4(c+(g-.5)/200.,1.);}'}));
  wlDome.renderOrder=-10;sky.add(wlDome);
  /* stars: round, each with its own size and warmth. The bright few carry a halo */
  var N=2600,R=wlSeed(909),P=new Float32Array(N*3),C=new Float32Array(N*4),i,g=new THREE.BufferGeometry();
  for(i=0;i<N;i++){var u=R()*6.2832,z=2*R()-1,dm=i>1100;if(dm)z=Math.max(-1,Math.min(1,-0.36+(R()+R()+R()-1.5)*0.42));var q=Math.sqrt(1-z*z),m=dm?0:Math.pow(R(),7),h=R();P[i*3]=380*q*Math.cos(u);P[i*3+1]=380*z;P[i*3+2]=380*q*Math.sin(u);
    C[i*4]=h<0.25?1:(h<0.6?0.92:0.7);C[i*4+1]=h<0.25?0.78:(h<0.6?0.94:0.84);C[i*4+2]=h<0.25?0.55:1;C[i*4+3]=(dm?0.05+0.16*R():0.10+0.25*R())+m;}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('sc',new THREE.BufferAttribute(C,4));
  var sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{r:{value:1}},vertexShader:'attribute vec4 sc;varying vec4 c;uniform float r;void main(){c=sc;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=(1.7+sc.a*sc.a*6.5)*r;}',
    fragmentShader:'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float f=max(0.,1.-d);gl_FragColor=vec4(c.rgb*(f*f*.55+smoothstep(.55,0.,d)*.9)*min(1.,c.a*1.5),1.);}'});
  var st=new THREE.Points(g,sm);st.onBeforeRender=function(r){sm.uniforms.r.value=r.getPixelRatio()*Math.max(0.8,Math.min(1.6,window.innerHeight/800));};st.frustumCulled=false;sky.add(st);
})();
function wlSkyThings(sec){
  if(wlSkyG[sec])return;var G=wlSkyG[sec]=new THREE.Group(),P,i;sky.add(G);
  if(sec===0){
    /* a ringed giant: slow bands, torn at the edges, with a few long-lived storms */
    var t0=skyBake(1024,512,['float y=d.y;vec3 k=d*vec3(2.2,9.,2.2);float q=fbm(k+3.),r=fbm(d*vec3(5.,26.,5.)+q*2.4);float l=y*8.5+(q-.5)*1.5+(r-.5)*.55;',
      'float b=.5+.5*sin(l*2.1),b2=.5+.5*sin(l*5.3+1.3);c=mix(vec3(.30,.40,.62),vec3(.86,.78,.66),b*.8+.2*r);c=mix(c,vec3(.62,.36,.24),smoothstep(.55,.95,b2)*.55);c*=.62+.6*r;',
      'vec3 e=d-normalize(vec3(.55,-.32,.75));float s=length(e*vec3(1.,2.1,1.))+.05*(q-.5);c=mix(c,vec3(.92,.62,.42)*(.7+.5*fbm(d*18.)),smoothstep(.20,.12,s));c*=1.-.35*smoothstep(.75,1.,abs(y));'].join('\n'));
    P=skyPlanet(58,t0,0x6fa2ff,{ring:[78,134]});P.position.set(-60,-78,-262);P.rotation.set(0.42,0,0.36);G.add(P);
    var rg=new THREE.RingGeometry(78,134,128,1).rotateX(Math.PI/2);
    P.add(new THREE.Mesh(rg,new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false,uniforms:{s:skySun},
      vertexShader:'varying vec3 p,w;void main(){p=position;w=mat3(modelMatrix)*position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:[SKYN,'varying vec3 p,w;uniform vec3 s;void main(){float r=length(p.xz),u=(r-78.)/56.;float fw=fwidth(r);float a=vn(vec3(r*.30,1.,2.))*.6+mix(.5,vn(vec3(r*.95,4.,2.)),clamp(1.4-fw*1.2,0.,1.))*.35+mix(.5,vn(vec3(r*3.,7.,1.)),clamp(1.-fw*3.5,0.,1.))*.12;a*=smoothstep(0.,.05,u)*(1.-smoothstep(.93,1.,u));a*=1.-.93*smoothstep(.03,.0,abs(u-.62));a*=.35+.65*smoothstep(.0,.35,u);',
        'float k=dot(w,s);float d=length(w-s*k);float sh=k<0.?smoothstep(54.,61.,d):1.;vec3 c=mix(vec3(.78,.66,.52),vec3(.55,.62,.76),smoothstep(.2,.9,u));gl_FragColor=vec4(c*(.05+.62*sh),clamp(a*.95,0.,.85));}'].join('\n')})));
    var t1=skyBake(512,256,'float h=fbm(d*3.2),k=fbm(d*11.);float cr=0.;for(int i=0;i<3;i++){vec3 g=d*(3.+float(i)*4.)+float(i)*7.;vec3 id=floor(g);vec3 o=fract(g)-.5-(vec3(h3(id),h3(id+3.),h3(id+7.))-.5)*.5;float q=length(o)*3.2;cr+=(smoothstep(1.,.8,q)*-.35+smoothstep(.25,.0,abs(q-1.))*.3)*step(.45,h3(id+11.));}c=vec3(.62,.58,.60)*(.35+.7*h+.35*k+cr*.5);');
    var mo=skyPlanet(11,t1,0x8090b0,{noair:1});mo.position.set(-262,-92,-120);G.add(mo);
  }else if(sec===1){
    /* a pale ice world, split by blue canyons, under thin cloud */
    var t2=skyBake(1024,512,['float q=fbm(d*2.4+4.),r=fbm(d*7.+q*2.);float v=1.-abs(2.*fbm(d*3.1+q*1.4+9.)-1.);v=pow(v,9.);float v2=pow(1.-abs(2.*fbm(d*8.+r*1.2)-1.),10.);float cap=smoothstep(.55,.85,abs(d.y)+(q-.5)*.5);',
      'c=mix(vec3(.34,.62,.72),vec3(.72,.90,.93),r);c=mix(c,vec3(.93,.98,1.),cap*.8);c=mix(c,vec3(.03,.22,.36),clamp(v*1.1+v2*.5,0.,1.)*(1.-cap*.6));float cl=smoothstep(.50,.78,fbm(d*vec3(3.,7.,3.)+r+20.));c=mix(c,vec3(1.),cl*.45);'].join('\n'));
    P=skyPlanet(46,t2,0x5ff0e6);P.position.set(-52,-76,-270);P.rotation.set(0.3,0.4,0.2);G.add(P);
    /* the comet: a white-hot head and two tails, one of dust, one of gas */
    var tm=new THREE.ShaderMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:SKYN+'\nvarying vec2 u;void main(){float x=u.x,v=(u.y-.5)*2.;float n=fbm(vec3(x*3.,v*9.,1.)),o1=(v-.20*x*x)/(.035+.55*pow(x,.85)),o2=(v+.40*x)/(.02+.08*x),m=fbm(vec3(x*2.,v*26.,5.));float a=exp(-o1*o1*3.)*pow(1.-x,1.7)*(.35+1.1*n)*(.6+.8*m),b=exp(-o2*o2*3.)*pow(1.-x,1.2)*(.4+.9*m);float i=smoothstep(0.,.03,x);gl_FragColor=vec4((vec3(.80,.92,.86)*a+vec3(.16,.62,.86)*b)*i*.85,1.);}'}),
      tl=new THREE.Mesh(new THREE.PlaneGeometry(330,96).translate(165,0,0),tm),C=new THREE.Group();
    C.add(tl);var h1=mkGlow(0xb8fff4,34,0.65),h2=mkGlow(0xffffff,9,1);C.add(h1,h2);C.position.set(-262,-84,-190);C.lookAt(0,0,0);C.rotateZ(0.08);G.add(C);
  }else{
    /* a broken world: black crust, burning seams, and a side blown clean off */
    var t3=skyBake(1024,512,['float q=fbm(d*2.6+2.),r=fbm(d*9.+q*2.);float v=1.-abs(2.*fbm(d*3.4+q*1.6+5.)-1.);v=pow(v,11.);float v2=pow(1.-abs(2.*fbm(d*7.5+r)-1.),13.)*.55;float hot=smoothstep(.35,.7,q);',
      'c=vec3(.10,.055,.06)*(.4+1.2*r);c+=vec3(1.,.30,.05)*(v+v2)*(.15+1.1*hot);c+=vec3(1.,.75,.35)*pow(v,2.5)*hot;'].join('\n'));
    var hit=new THREE.Vector3(0.62,0.42,0.66).normalize(),g=new THREE.SphereGeometry(62,64,42),p=g.attributes.position,n=new THREE.Vector3();
    for(i=0;i<p.count;i++){n.fromBufferAttribute(p,i).normalize();var d=Math.acos(Math.min(1,n.dot(hit)))+0.09*Math.sin(n.x*13+n.y*9)+0.06*Math.sin(n.z*21-n.y*17),k=d<0.62?Math.min(1,(0.62-d)*7):0,r=62*(1-0.30*k+0.05*k*Math.sin(n.x*30)*Math.sin(n.y*27));p.setXYZ(i,n.x*r,n.y*r,n.z*r);}
    g.computeVertexNormals();
    P=skyPlanet(62,t3,0xff5a2a,{geo:g,glow:1});P.position.set(-78,-84,-255);P.rotation.set(0.2,-0.5,0.25);G.add(P);
    var ch=new THREE.InstancedMesh(wlChunk(71,1),new THREE.MeshLambertMaterial({color:0x4a2a2c,emissive:0x240602,fog:false,vertexColors:true}),30),o2=new THREE.Object3D(),R=wlSeed(55),q=new THREE.Vector3();
    for(i=0;i<30;i++){q.copy(hit).multiplyScalar(56+R()*66);q.x+=(R()-0.5)*(30+i*2);q.y+=(R()-0.5)*(30+i*2);q.z+=(R()-0.5)*30;o2.position.copy(q);o2.rotation.set(R()*6,R()*6,R()*6);o2.scale.setScalar(1.2+R()*R()*9);o2.updateMatrix();ch.setMatrixAt(i,o2.matrix);}
    ch.frustumCulled=false;P.add(ch);
    var gl=mkGlow(0xff5a18,110,0.5);gl.position.copy(hit).multiplyScalar(46);P.add(gl);
  }
}
