/* ---------- renderer, camera, lights ---------- */
var DPRCAP=2;try{if(window.matchMedia("(pointer:coarse)").matches)DPRCAP=1.75;}catch(_){}
var renderer;try{renderer=new THREE.WebGLRenderer({antialias:true});}catch(e){$('nogl').hidden=false;throw e;}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,DPRCAP));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
document.body.prepend(renderer.domElement);
var scene=new THREE.Scene();
scene.background=new THREE.Color(0x05060d);
scene.fog=new THREE.Fog(0x141c3e,38,210); /* blue haze: far things fade and cool, which is how the eye reads distance */
var fxT={value:0},camBaseFov=90,shake=0,slowT=0,swoopT=0,camZoomU=1;
var cam=new THREE.PerspectiveCamera(90,1,0.3,600);
/* a normal lens, low and behind the haul: near things are big, far things are small, and hulls have sides */
function resize(){
  var w=window.innerWidth,h=window.innerHeight,a=w/h;
  renderer.setSize(w,h);cam.aspect=a;
  camBaseFov=a<1?Math.min(82,66+(1-a)*26):58;cam.fov=camBaseFov;
  cam.updateProjectionMatrix();
}
window.addEventListener('resize',resize);resize();
var wlHemi=new THREE.HemisphereLight(0x7f97ff,0x2a1c30,0.3);scene.add(wlHemi);
/* hard warm sun that slowly circles, plus a cold rim light from the other side */
var sun=new THREE.DirectionalLight(0xffe6c4,2.1);sun.position.set(8,20,6);scene.add(sun);scene.add(sun.target);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
var sc=sun.shadow.camera;sc.left=-26;sc.right=26;sc.top=26;sc.bottom=-26;sc.near=1;sc.far=120;
sun.shadow.bias=-0.0012;sun.shadow.normalBias=0.11;
var rim=new THREE.DirectionalLight(0x5f9cff,1.1);scene.add(rim);
/* everything in play lives in W, which tumbles slowly against the fixed stars */
var W=new THREE.Group();scene.add(W);
var CALM=false;try{CALM=window.matchMedia('(prefers-reduced-motion:reduce)').matches;}catch(_){}
/* a small made-up sky, blurred once at start-up, so metal, visors and the diamond have something to reflect: dark above, a warm glow along
   the horizon, brown light bounced off the rock below, and a sun */
var ENV=null;
try{(function(){
  var es=new THREE.Scene(),pg=new THREE.PMREMGenerator(renderer);
  es.add(new THREE.Mesh(new THREE.SphereGeometry(50,32,24),new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 d;void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.10,.17,.42),vec3(.02,.03,.10),smoothstep(0.,.9,y));c=mix(c,vec3(.30,.17,.10),smoothstep(.05,-.55,y));float hq=y*5.5-.35*sin(n.x*3.+n.z*2.),h=exp(-hq*hq);c+=vec3(.95,.62,.36)*h*(.45+.4*sin(atan(n.z,n.x)*2.+.8));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'})));
  [[0xffe9c8,9,9,20,26,18,9],[0x6fa4ff,16,16,-24,8,-14,1.5],[0xc080ff,14,6,4,-24,-20,0.7],[0xffffff,3,20,-14,16,20,2.2],[0x35d0ff,10,4,22,-4,-20,1.2]].forEach(function(q){
    var c=new THREE.Color(q[0]).multiplyScalar(q[6]),m=new THREE.Mesh(q[6]>5?new THREE.CircleGeometry(q[1]/2,20):new THREE.PlaneGeometry(q[1],q[2]),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,toneMapped:false}));m.position.set(q[3],q[4],q[5]);m.lookAt(0,0,0);es.add(m);});
  ENV=pg.fromScene(es,0.035).texture;pg.dispose();
})();}catch(_){ENV=null;}
function glowTex(){var cv=document.createElement('canvas');cv.width=cv.height=64;var cx=cv.getContext('2d'),g=cx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(0.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=g;cx.fillRect(0,0,64,64);return new THREE.CanvasTexture(cv);}
var GLOW=glowTex();
function mkGlow(col,size,op){var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:GLOW,color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.set(size,size,1);sp.raycast=function(){};return sp;}

/* ---------- speed streaks: dust that rushes past at many depths ---------- */
var DN=150,dust=[],dpos=new Float32Array(DN*6),dcol=new Float32Array(DN*6),windV=new THREE.Vector3(-0.8,-0.22,0.55).normalize();
var dgeo=new THREE.BufferGeometry(),wlDust=[0.8,0.9,1,1]; /* tint and streak length, set per sector */
(function(){
  dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));dgeo.setAttribute('color',new THREE.BufferAttribute(dcol,3));
  var l=new THREE.LineSegments(dgeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));
  l.frustumCulled=false;scene.add(l);
  for(var i=0;i<DN;i++)dust.push({x:(rnd()-0.5)*110,y:(rnd()-0.5)*52,z:(rnd()-0.5)*110,s:5+rnd()*rnd()*28,b:0.25+rnd()*0.55});
})();
function updDust(dt,hsp){
  var i,d,len,k=1+hsp*0.05;
  for(i=0;i<DN;i++){
    d=dust[i];
    d.x+=windV.x*d.s*k*dt;d.y+=windV.y*d.s*k*dt;d.z+=windV.z*d.s*k*dt;
    if(d.x-tgtW.x>55)d.x-=110;else if(d.x-tgtW.x<-55)d.x+=110;
    if(d.y-tgtW.y>28)d.y-=52;else if(d.y-tgtW.y<-26)d.y+=52;
    if(d.z-tgtW.z>55)d.z-=110;else if(d.z-tgtW.z<-55)d.z+=110;
    len=d.s*0.085*k*wlDust[3];
    dpos[i*6]=d.x;dpos[i*6+1]=d.y;dpos[i*6+2]=d.z;
    dpos[i*6+3]=d.x-windV.x*len;dpos[i*6+4]=d.y-windV.y*len;dpos[i*6+5]=d.z-windV.z*len;
    dcol[i*6]=d.b*wlDust[0];dcol[i*6+1]=d.b*wlDust[1];dcol[i*6+2]=d.b*wlDust[2];
  }
  dgeo.attributes.position.needsUpdate=true;dgeo.attributes.color.needsUpdate=true;
}

/* ---------- small builders shared by the world, the ship and the gem ---------- */
/* glue many small shapes into one draw call. Each part: {g:geometry, c:colour, m:matrix, uv:[u0,v0,u1,v1]} */
function wlMerge(parts){
  var n=0,i,j,k=0,P,N,C,U,cc=new THREE.Color(),v=new THREE.Vector3(),nm=new THREE.Matrix3(),out=new THREE.BufferGeometry();
  for(i=0;i<parts.length;i++){var g0=parts[i].g;if(g0.index){parts[i].g=g0.toNonIndexed();g0.dispose();}n+=parts[i].g.attributes.position.count;}
  P=new Float32Array(n*3);N=new Float32Array(n*3);C=new Float32Array(n*3);U=new Float32Array(n*2);
  for(i=0;i<parts.length;i++){
    var q=parts[i],a=q.g.attributes;cc.setHex(q.c===undefined?0xffffff:q.c);if(q.m)nm.getNormalMatrix(q.m);
    for(j=0;j<a.position.count;j++,k++){
      v.fromBufferAttribute(a.position,j);if(q.m)v.applyMatrix4(q.m);P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;
      v.fromBufferAttribute(a.normal,j);if(q.m)v.applyMatrix3(nm).normalize();N[k*3]=v.x;N[k*3+1]=v.y;N[k*3+2]=v.z;
      var ac=a.color;C[k*3]=cc.r*(ac?ac.getX(j):1);C[k*3+1]=cc.g*(ac?ac.getY(j):1);C[k*3+2]=cc.b*(ac?ac.getZ(j):1);
      if(a.uv&&q.uv){U[k*2]=q.uv[0]+(q.uv[2]-q.uv[0])*a.uv.getX(j);U[k*2+1]=q.uv[1]+(q.uv[3]-q.uv[1])*a.uv.getY(j);}
    }
    q.g.dispose();
  }
  out.setAttribute('position',new THREE.BufferAttribute(P,3));out.setAttribute('normal',new THREE.BufferAttribute(N,3));out.setAttribute('color',new THREE.BufferAttribute(C,3));out.setAttribute('uv',new THREE.BufferAttribute(U,2));
  return out;
}
var wlObj=new THREE.Object3D();
function wlMat(x,y,z,rx,ry,rz,sx,sy,sz){wlObj.position.set(x,y,z);wlObj.rotation.set(rx||0,ry||0,rz||0);wlObj.scale.set(sx||1,sy||sx||1,sz||sx||1);wlObj.updateMatrix();return wlObj.matrix.clone();}
/* a six-sided crystal standing on the origin, pointing up */
function wlCrystal(r,h){var g=new THREE.LatheGeometry([[0.001,-0.12*h],[r*0.8,0],[r,h*0.62],[0.001,h]].map(function(q){return new THREE.Vector2(q[0],q[1]);}),6).toNonIndexed();g.computeVertexNormals();var p=g.attributes.position,c=new Float32Array(p.count*3),i;for(i=0;i<p.count;i++){var u=Math.max(0,Math.min(1,p.getY(i)/h));c[i*3]=0.45+0.6*u;c[i*3+1]=0.6+0.45*u;c[i*3+2]=0.72+0.33*u;}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g;}
/* a made-up random stream with its own seed, so a shape is the same on every device */
function wlSeed(s){return function(){s=(s*16807)%2147483647;return s/2147483647;};}

/* a boulder: a ball cut by a dozen random planes, then worn. Hard breaks, soft corners, dark in the hollows and pale along the edges */
function wlChunk(seed,det,cuts,wear){
  var g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,n=p.count,R=wlSeed(seed*131+17),pl=[],i,j,k,map={},id=[],U=[],r=[],nb=[],N=[],c,x,y,z;
  if(g.index){g=g.toNonIndexed();p=g.attributes.position;n=p.count;}
  for(i=0;i<(cuts||13);i++){c=wlDir(R);c.push(0.70+R()*0.26);pl.push(c);}
  for(i=0;i<n;i++){x=p.getX(i);y=p.getY(i);z=p.getZ(i);k=Math.round(x*900)+'_'+Math.round(y*900)+'_'+Math.round(z*900);if(map[k]===undefined){map[k]=U.length;U.push([x,y,z]);nb.push([]);N.push([0,0,0]);}id.push(map[k]);}
  for(i=0;i<U.length;i++){x=U[i][0];y=U[i][1];z=U[i][2];var f=1.02,e=0;for(j=0;j<pl.length;j++){c=pl[j];var d=x*c[0]+y*c[1]+z*c[2];if(d>0.25)f=Math.min(f,c[3]/d);}
    f*=1+0.05*Math.sin(x*4.1+seed)*Math.sin(y*3.7+seed*1.7)+0.028*Math.sin(z*9.3-seed)*Math.sin(x*8.1+y*5.2);r.push(f);}
  for(i=0;i<n;i+=3)for(j=0;j<3;j++){nb[id[i+j]].push(id[i+(j+1)%3],id[i+(j+2)%3]);}
  var co=new Float32Array(n*3),no=g.attributes.normal,sm=wear===undefined?0.4:wear;
  for(i=0;i<n;i++){k=id[i];p.setXYZ(i,U[k][0]*r[k],U[k][1]*r[k],U[k][2]*r[k]);}
  for(i=0;i<n;i+=3){var ax=p.getX(i),ay=p.getY(i),az=p.getZ(i),ux=p.getX(i+1)-ax,uy=p.getY(i+1)-ay,uz=p.getZ(i+1)-az,vx=p.getX(i+2)-ax,vy=p.getY(i+2)-ay,vz=p.getZ(i+2)-az,nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;
    for(j=0;j<3;j++){no.setXYZ(i+j,nx/l,ny/l,nz/l);c=N[id[i+j]];c[0]+=nx;c[1]+=ny;c[2]+=nz;}}
  for(i=0;i<n;i++){k=id[i];c=N[k];l=Math.hypot(c[0],c[1],c[2])||1;x=no.getX(i)*(1-sm)+c[0]/l*sm;y=no.getY(i)*(1-sm)+c[1]/l*sm;z=no.getZ(i)*(1-sm)+c[2]/l*sm;var l2=Math.hypot(x,y,z)||1;no.setXYZ(i,x/l2,y/l2,z/l2);
    var av=0;for(j=0;j<nb[k].length;j++)av+=r[nb[k][j]];av/=nb[k].length;var a=Math.max(0.5,Math.min(1.5,0.80+(r[k]-0.82)*0.9+(r[k]-av)*7));co[i*3]=co[i*3+1]=co[i*3+2]=a;}
  g.setAttribute('color',new THREE.BufferAttribute(co,3));g.deleteAttribute('uv');return g;
}
/* one tiling texture feeds every rock: red is grain, green is the distance to the nearest crack, blue and alpha are the slope of the grain.
   The slope is worked out here, from full-precision heights: taking it in the shader from 8-bit heights drew black dotted contour lines. */
var wlTex=(function(){
  var S=256,d=new Uint8Array(S*S*4),R=wlSeed(4242),G=6,cx=[],cy=[],i,x,y,o,lat=[],hh=new Float32Array(S*S);
  for(i=0;i<G*G;i++){cx.push(R());cy.push(R());}
  [8,16,32,64].forEach(function(n){var a=new Float32Array(n*n);for(var j=0;j<n*n;j++)a[j]=R();lat.push([n,a]);});
  for(y=0;y<S;y++)for(x=0;x<S;x++){
    var h=0,amp=0.5;
    for(o=0;o<4;o++){var n=lat[o][0],a=lat[o][1],fx=x/S*n,fy=y/S*n,ix=Math.floor(fx),iy=Math.floor(fy),u=fx-ix,v=fy-iy,i1=(ix+1)%n,j1=(iy+1)%n;u=u*u*(3-2*u);v=v*v*(3-2*v);
      h+=amp*((a[iy*n+ix]*(1-u)+a[iy*n+i1]*u)*(1-v)+(a[j1*n+ix]*(1-u)+a[j1*n+i1]*u)*v);amp*=0.55;}
    var wx=x/S*G+(h-0.5)*0.55,wy=y/S*G+(h-0.5)*0.4,gx=Math.floor(wx),gy=Math.floor(wy),f1=9,f2=9;
    for(var p=-1;p<=1;p++)for(var q=-1;q<=1;q++){var c=((gy+q+G)%G)*G+(gx+p+G)%G,dx=gx+p+cx[c]-wx,dy=gy+q+cy[c]-wy,ds=Math.sqrt(dx*dx+dy*dy);if(ds<f1){f2=f1;f1=ds;}else if(ds<f2)f2=ds;}
    i=(y*S+x)*4;d[i]=Math.max(0,Math.min(255,(h-0.2)*1.45*255));d[i+1]=Math.min(255,(f2-f1)*2*255);hh[y*S+x]=h;
  }
  for(y=0;y<S;y++)for(x=0;x<S;x++){i=(y*S+x)*4;d[i+2]=Math.max(0,Math.min(255,127.5+(hh[y*S+(x+1)%S]-hh[y*S+(x+S-1)%S])*900));d[i+3]=Math.max(0,Math.min(255,127.5+(hh[((y+1)%S)*S+x]-hh[((y+S-1)%S)*S+x])*900));}
  var t=new THREE.DataTexture(d,S,S,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
})();
/* rock, ice and slag are one material with different numbers, so changing sector never compiles a shader */
function wlRockMat(opt,scale){
  var m=new THREE.MeshStandardMaterial(opt);m.roughness=0.95;return wlRockPatch(m,scale);
}
function wlRockPatch(m,scale){
  var u={wT:{value:wlTex},wS:{value:scale},wY:{value:1},wDp:{value:0},wFar:{value:0},wSp:{value:0},wTm:fxT,wSky:{value:new THREE.Color(0x05060d)},wC:{value:new THREE.Vector4(0.1,0.3,0.3,0.4)},wCol:{value:new THREE.Color(0x000000)},wGlow:{value:new THREE.Color(0x000000)},wRim:{value:new THREE.Color(0x000000)}};
  m.userData.wl=u;
  m.onBeforeCompile=function(sh){
    for(var k in u)sh.uniforms[k]=u[k];
    sh.vertexShader='varying vec3 wP;varying vec3 wN;varying vec3 wV;uniform float wS,wY,wSp,wTm;\nmat3 wTurn(vec3 o){float h=fract(dot(o,vec3(.37,.71,.53)));float a=wSp*wTm*(.25+h)*(h>.5?1.:-1.);float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}\n'+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n#ifdef USE_INSTANCING\nif(wSp>0.)objectNormal=wTurn(instanceMatrix[3].xyz)*objectNormal;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nif(wSp>0.)transformed=wTurn(instanceMatrix[3].xyz)*transformed;\n#endif\nwP=position*wS*vec3(1.,wY,1.);wN=normal;wV=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position;');
    sh.fragmentShader='#if __VERSION__>=300\n#define WG(u,a,b) textureGrad(wT,u,a,b)\n#else\n#define WG(u,a,b) texture2D(wT,u)\n#endif\nvarying vec3 wP;varying vec3 wN;uniform sampler2D wT;uniform vec4 wC;uniform vec3 wCol,wGlow,wRim;uniform float wDp,wFar;uniform vec3 wSky;varying vec3 wV;uniform mat3 normalMatrix;\n'+sh.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\nvec3 ww=abs(normalize(wN));ww*=ww;ww*=ww;ww/=ww.x+ww.y+ww.z;ww=max(ww-.05,0.);ww/=ww.x+ww.y+ww.z;vec3 gx=dFdx(wP),gy=dFdy(wP);vec4 wx=vec4(.5),wy=wx,wz=wx,dx=wx,dy=wx,dz=wx;\nif(ww.x>0.){wx=WG(wP.zy,gx.zy,gy.zy);dx=WG(wP.zy*5.3+.21,gx.zy*5.3,gy.zy*5.3);}if(ww.y>0.){wy=WG(wP.xz+.37,gx.xz,gy.xz);dy=WG(wP.xz*5.3+.53,gx.xz*5.3,gy.xz*5.3);}if(ww.z>0.){wz=WG(wP.xy+.71,gx.xy,gy.xy);dz=WG(wP.xy*5.3+.87,gx.xy*5.3,gy.xy*5.3);}\nvec2 wa=wx.rg*ww.x+wy.rg*ww.y+wz.rg*ww.z;float wd=dx.r*ww.x+dy.r*ww.y+dz.r*ww.z;wa.r=mix(wa.r,wd,.42);\nfloat wk=(1.-smoothstep(0.,wC.x,wa.g))*step(.01,wC.y);wk*=wk*(3.-2.*wk);diffuseColor.rgb*=1.+wC.w*(wa.r-.5)*2.;diffuseColor.rgb=mix(diffuseColor.rgb,wCol,wk*wC.y);if(wDp>0.){vec3 vd=normalize(wV);for(int i=1;i<3;i++){vec3 q=(wP-vd*wDp*float(i)*.5)*(1.+.35*float(i))+float(i)*.31;float g=0.;if(ww.x>0.)g+=WG(q.zy,gx.zy*1.7,gy.zy*1.7).g*ww.x;if(ww.y>0.)g+=WG(q.xz,gx.xz*1.7,gy.xz*1.7).g*ww.y;if(ww.z>0.)g+=WG(q.xy,gx.xy*1.7,gy.xy*1.7).g*ww.z;float k=1.-smoothstep(0.,.05+.04*float(i),g);diffuseColor.rgb+=vec3(.02,.09,.13)*k*k/float(i);}float fro=smoothstep(.62,1.15,normalize(wN).y+(wa.r-.5)*1.25);diffuseColor.rgb=mix(diffuseColor.rgb*(.70+.55*wa.r),vec3(.40,.60,.70),fro*.55);float th=pow(1.-abs(dot(vd,normalize(wN))),2.);diffuseColor.rgb+=vec3(.02,.16,.17)*th;}')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 wg=vec3(0.,wx.a-.5,wx.b-.5)*ww.x+vec3(wy.b-.5,0.,wy.a-.5)*ww.y+vec3(wz.b-.5,wz.a-.5,0.)*ww.z;wg+=.75*(vec3(0.,dx.a-.5,dx.b-.5)*ww.x+vec3(dy.b-.5,0.,dy.a-.5)*ww.y+vec3(dz.b-.5,dz.a-.5,0.)*ww.z);normal=normalize(normal-normalMatrix*wg*wC.z/length(normalMatrix[0]));}')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat hot=smoothstep(.25,.75,texture2D(wT,wP.xz*.31+wP.y*.17).r);totalEmissiveRadiance+=wGlow*(wk*wk*(.35+1.5*hot)+(1.-smoothstep(0.,wC.x*3.5,wa.g))*.16*hot);totalEmissiveRadiance+=wRim*pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5);')
      .replace('#include <fog_fragment>','#include <fog_fragment>\nif(wFar>0.){float l=dot(gl_FragColor.rgb,vec3(.3,.55,.15));gl_FragColor.rgb=mix(mix(gl_FragColor.rgb,vec3(l),.35),wSky,wFar);}');
  };
  return m;
}
/* c: crack width, crack strength, bump, grain contrast. */
function wlRockSet(m,c,col,glow,gk,rimc,rk){var u=m.userData.wl;u.wC.value.set(c[0],c[1],c[2],c[3]);u.wCol.value.setHex(col);u.wGlow.value.setHex(glow).multiplyScalar(gk);u.wRim.value.setHex(rimc).multiplyScalar(rk);}

/* the belt: a field of rocks above, beneath and beyond the play layer. It never touches the game; it is there so that
   moving feels like moving through somewhere. Two draw calls for the lot, and one more for the wrecks of sector 2. */
var belt=new THREE.Group(),wlBelt=[],wlBeltG=[[],[],[]],wlWreck=null,wlBeltM=wlRockMat({color:0xffffff,vertexColors:true},0.42);W.add(belt);
(function(){
  var o=new THREE.Object3D(),cc=new THREE.Color();
  for(var k=0;k<3;k++){
    var g=wlChunk(k*3+4,[3,1,1][k]);wlBeltG[0].push(g);
    var n=[18,120,34][k],im=new THREE.InstancedMesh(g,wlBeltM,n),rl=[];
    for(var i=0;i<n;i++){
      var a=rnd()*Math.PI*2,d=k===1?14+Math.sqrt(rnd())*105:k?72+Math.sqrt(rnd())*78:32+Math.sqrt(rnd())*40,y=-9-rnd()*rnd()*44,sz=k===1?0.35+rnd()*rnd()*1.7:2+rnd()*rnd()*8;
      if(d>62&&rnd()<0.45)y=(rnd()-0.5)*46;
      if(d<=62)y-=sz;
      o.position.set(Math.cos(a)*d,y,Math.sin(a)*d);o.rotation.set(rnd()*6,rnd()*6,rnd()*6);o.scale.set(sz,sz*(0.6+rnd()*0.4),sz*(0.75+rnd()*0.4));o.updateMatrix();
      im.setMatrixAt(i,o.matrix);im.setColorAt(i,cc.setHex(0xffffff));rl.push(rnd(),rnd(),rnd());
    }
    im.userData.rl=rl;im.frustumCulled=false;belt.add(im);wlBelt.push(im);
  }
})();
function wlBeltShapes(sec){
  if(wlBeltG[sec].length)return wlBeltG[sec];
  var g,i,q=[],R=wlSeed(77+sec);
  if(sec===1){
    /* clusters of crystals, big, and single shards, small */
    for(i=0;i<6;i++){var a=i*1.05+R(),t=i?0.55+R()*0.5:0;q.push({g:wlCrystal(0.3+R()*0.16,i?0.8+R()*0.5:1.35),m:wlMat(0,-0.25,0,t*Math.cos(a),0,t*Math.sin(a))});}
    g=wlMerge(q);wlBeltG[1]=[g,wlCrystal(0.42,2).translate(0,-0.9,0),g];
  }else{
    /* slag: torn, angular lumps */
    for(i=0;i<2;i++)wlBeltG[2].push(wlChunk(i*7+23,i?1:3,20,0.2));
  }
  return wlBeltG[sec];
}
/* torn pieces of old ships: a rib cage of curved plate, a snapped spar and a dead engine */
function wlWrecks(){
  var q=[],i,a,im,o=new THREE.Object3D(),R=wlSeed(991);
  for(i=0;i<5;i++)q.push({g:new THREE.TorusGeometry(2.1,0.15,4,14,3.4+R()*1.2),c:i%2?0x2a2428:0x3a2420,m:wlMat(0,0,i*1.25-2.5,0,0,R()*0.5)});
  for(i=0;i<9;i++){a=0.3+R()*3.4;q.push({g:new THREE.CylinderGeometry(2.02,2.02,1.1+R()*0.3,4,1,true,0,0.62),c:[0x4c464e,0x35313a,0x5a2c20][i%3],m:wlMat(0,0,(i%4)*1.25-1.9,Math.PI/2,0,0).multiply(wlMat(0,0,0,0,a,0))});
    q.push({g:new THREE.CylinderGeometry(1.96,1.96,1.1,4,1,true,0,0.62).scale(-1,1,1),c:0x1a161c,m:wlMat(0,0,(i%4)*1.25-1.9,Math.PI/2,0,0).multiply(wlMat(0,0,0,0,a+0.62,0,-1,1,1))});}
  q.push({g:new THREE.BoxGeometry(0.4,0.4,8.4),c:0x2e282c,m:wlMat(-0.3,-2,0.6,0.08,0.1,0.4)},{g:new THREE.CylinderGeometry(0.9,1.25,1.8,10),c:0x242026,m:wlMat(0.4,-0.5,-3.7,1.5,0,0.3)},{g:new THREE.CylinderGeometry(0.8,0.8,0.1,10),c:0xff6a20,m:wlMat(0.4,-0.6,-4.62,1.5,0,0.3)});
  for(i=0;i<3;i++)q.push({g:new THREE.BoxGeometry(2.6+R()*2,0.12,1.4),c:i?0x5a2c20:0x4c464e,m:wlMat((R()-0.5)*4,2+R(),(R()-0.5)*5,R()*2,R()*3,R())});
  im=new THREE.InstancedMesh(wlMerge(q),new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:0.7,metalness:0.3,envMap:ENV,envMapIntensity:0.35}),9);
  /* the first few are placed where the camera looks while drilling and while hauling; the rest are scattered */
  var at=[[-40,-17,-22,1.5],[16,-19,-44,1.7],[-16,-24,-66,2.2],[-66,-6,-34,2.2]];
  for(i=0;i<9;i++){a=R()*6.283;var d=30+R()*60,b=at[i]||[Math.cos(a)*d,-12-R()*22,Math.sin(a)*d,1.1+R()*1.4];
    o.position.set(b[0],b[1],b[2]);o.rotation.set(R()*6,R()*6,R()*6);o.scale.setScalar(b[3]);o.updateMatrix();im.setMatrixAt(i,o.matrix);}
  im.frustumCulled=false;belt.add(im);return im;
}

/* ---------- the asteroid ----------
   Three characters (cratered stone, split ice, plated slag) on one mesh. The form is worked out once per sector, then every level turns it
   to a fresh side and scoops out a bowl exactly where the diamond sits, so what is left behind is a real hole. */
var rockGeo=new THREE.IcosahedronGeometry(RR,20),wlU=[],wlIx=null,wlForm=[null,null,null],wlX=null,wlShapeKey='',wlPeb=[null,null,null];
(function(){
  var pa=rockGeo.attributes.position,map={},i,k,l;wlIx=new Uint16Array(pa.count);
  for(i=0;i<pa.count;i++){
    var x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);k=Math.round(x*500)+'_'+Math.round(y*500)+'_'+Math.round(z*500);
    if(map[k]===undefined){map[k]=wlU.length/3;l=Math.hypot(x,y,z);wlU.push(x/l,y/l,z/l);}
    wlIx[i]=map[k];
  }
  rockGeo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(pa.count*3),3));
})();
var rock=new THREE.Mesh(rockGeo,wlRockMat({color:0xffffff,vertexColors:true},0.13));
rock.scale.set(1,0.62,1);rock.material.userData.wl.wY.value=0.62;rock.castShadow=true;rock.receiveShadow=true;W.add(rock);
function wlDir(R,ymax){var u=(R()*2-1)*(ymax||1),a=R()*6.283,q=Math.sqrt(1-u*u);return [q*Math.cos(a),u,q*Math.sin(a)];}
function wlFormOf(sec){
  if(wlForm[sec])return wlForm[sec];
  var n=wlU.length/3,rad=new Float32Array(n),shd=new Float32Array(n),i,j,k,c,d,R=wlSeed([1371,2207,3343][sec]),cr=[],pl=[];
  if(sec===0){for(i=0;i<18;i++){c=wlDir(R);c.push(0.80+R()*0.24);pl.push(c);}
    /* craters of three sizes, never two alike side by side: a pair of pits reads as a face */
    var tr=0;while(cr.length<34&&tr++<900){c=wlDir(R,0.9);k=cr.length;c.push(k<1?0.50:(k<6?0.22+R()*0.11:0.07+R()*R()*0.13));for(j=0;j<cr.length;j++){d=Math.acos(Math.max(-1,Math.min(1,c[0]*cr[j][0]+c[1]*cr[j][1]+c[2]*cr[j][2])));if(d<(c[3]+cr[j][3])*(c[3]<0.2&&cr[j][3]>0.4?0.95:1.5))break;}if(j===cr.length)cr.push(c);}}
  else if(sec===1){for(i=0;i<34;i++){c=wlDir(R);c.push(0.93+R()*0.075);pl.push(c);}}
  else{for(i=0;i<46;i++){c=wlDir(R);c.push(0.95+R()*0.11);pl.push(c);}}
  for(i=0;i<n;i++){
    var x=wlU[i*3],y=wlU[i*3+1],z=wlU[i*3+2],f=1,s=0;
    if(sec===0){
      f=1.06;for(j=0;j<pl.length;j++){c=pl[j];d=x*c[0]+y*c[1]+z*c[2];if(d>0.3){var fq=c[3]/d;if(fq<f+0.05)f=fq>f?f-0.0:fq+(f-fq)*Math.max(0,1-(f-fq)/0.05)*0.25;}}
      f=f*0.985+0.022*Math.sin(x*4.6+z*3.2)+0.016*Math.sin(y*8+x*4.4)-0.030*Math.pow(1-Math.abs(Math.sin(x*5.2-z*3.1+y*4)),4)+0.008*Math.sin(x*15+y*9)*Math.sin(z*13-x*5)+0.005*Math.sin(x*31+z*27)*Math.sin(y*29-x*11);
      s=(f-0.96)*1.6;
      for(j=0;j<cr.length;j++){c=cr[j];d=x*c[0]+y*c[1]+z*c[2];if(d<0.4)continue;d=Math.acos(Math.min(1,d))/c[3];
        if(d<2){d*=1+0.06*Math.sin(x*23+j)*Math.sin(z*19+y*17);var bowl=d<1?-0.30*(1-d*d*d*d):0,lip=0.115*Math.exp(-Math.pow((d-1.05)/(d<1.05?0.11:0.24),2)),pk=c[3]>0.4?0.07*Math.exp(-d*d*34):0;f+=(bowl+lip+pk)*c[3];s+=(d<1?-0.30*(1-d*d*0.4):0)+lip*3.2+(d>1.1?0.10*(2-d)*(0.6+0.8*Math.max(0,Math.sin(Math.atan2(y-c[1],x-c[0])*9+j))):0);}}
    }else if(sec===1){
      /* the nearest of a set of random planes: broad flat faces that meet at hard edges */
      f=9;for(j=0;j<pl.length;j++){c=pl[j];d=x*c[0]+y*c[1]+z*c[2];if(d>0.2&&c[3]/d<f){f=c[3]/d;s=((j*7)%5)*0.05-0.16+Math.max(0,c[1])*0.35;}}
      f=Math.min(1.09,f);
    }else{
      /* plates that have pulled apart, each at its own height */
      var b1=-9,b2=-9,bi=0;for(j=0;j<pl.length;j++){c=pl[j];d=x*c[0]+y*c[1]+z*c[2]+0.05*Math.sin(x*9+j)*Math.sin(z*8);if(d>b1){b2=b1;b1=d;bi=j;}else if(d>b2)b2=d;}
      d=Math.min(1,(b1-b2)/0.05);f=pl[bi][3]-0.075*(1-d)*(1-d)+0.02*Math.sin(x*17+y*11)*Math.sin(z*14);s=-0.5*(1-d)+((bi*5)%4)*0.07;
    }
    rad[i]=f;shd[i]=s;
  }
  return wlForm[sec]={r:rad,s:shd};
}
var wlTint=[[0.36,0.215,0.135],[0.045,0.150,0.255],[0.052,0.048,0.062]],wlSmooth=[0.62,0.62,0.35];
function wlShape(sec,turn,r){
  var key=sec+'_'+turn+'_'+r;if(key===wlShapeKey)return;wlShapeKey=key;
  var F=wlFormOf(sec),n=wlU.length/3,X=new Float32Array(n*3),S=new Float32Array(n),NN=new Float32Array(n*3),i,k,ca=Math.cos(turn),sa=Math.sin(turn),
      cy=0.95,cz=-(RR+r*0.3),R=r*1.1,cl=cy*cy+cz*cz,tc=wlTint[sec],sm=wlSmooth[sec];
  for(i=0;i<n;i++){
    var x0=wlU[i*3],y=wlU[i*3+1],z0=wlU[i*3+2],x=x0*ca+z0*sa,z=-x0*sa+z0*ca,f=F.r[i],s=F.s[i];
    /* keep the working face tidy: no crater swallows a seam */
    var fr=Math.max(0,Math.min(1,(-z-0.3)*2.2))*Math.max(0,1-Math.abs(y)*1.1);f+=(0.99-f)*fr*0.72;s*=1-fr*0.5;
    /* the bowl. Work in world shape (y squashed) along the line from the middle of the rock */
    var wx=x*f*RR,wy=y*f*RR*0.62,wz=z*f*RR,dl=Math.hypot(wx,wy-cy,wz-cz)/R;
    if(z<0&&dl<1.45){var L=Math.hypot(wx,wy,wz),b=(wy*cy+wz*cz)/L,q=b*b-(cl-R*R);
      if(dl<1&&q>0){f*=Math.max(0.55,(b-Math.sqrt(q))/L);s=-0.5;}else if(dl>=1){var lp=Math.max(0,1-(dl-1)/0.4);f+=0.035*lp*lp*(1+0.7*Math.sin(i*2.4));s+=0.25*lp;}}
    X[i*3]=x*f*RR;X[i*3+1]=y*f*RR;X[i*3+2]=z*f*RR;S[i]=s;
  }
  wlX=X;
  var pa=rockGeo.attributes.position.array,na=rockGeo.attributes.normal.array,co=rockGeo.attributes.color.array,m=wlIx.length,A,B,C,t;
  for(t=0;t<m;t+=3){
    A=wlIx[t]*3;B=wlIx[t+1]*3;C=wlIx[t+2]*3;
    var ux=X[B]-X[A],uy=X[B+1]-X[A+1],uz=X[B+2]-X[A+2],vx=X[C]-X[A],vy=X[C+1]-X[A+1],vz=X[C+2]-X[A+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    var sh=Math.max(0.22,1+(S[A/3]+S[B/3]+S[C/3])/3);
    for(k=0;k<3;k++){var o=(t+k)*3,q0=wlIx[t+k],sv=Math.max(0.2,1+S[q0]);
      pa[o]=X[q0*3];pa[o+1]=X[q0*3+1];pa[o+2]=X[q0*3+2];na[o]=nx;na[o+1]=ny;na[o+2]=nz;
      NN[q0*3]+=nx;NN[q0*3+1]+=ny;NN[q0*3+2]+=nz;co[o]=tc[0]*sv;co[o+1]=tc[1]*sv;co[o+2]=tc[2]*sv;}
  }
  /* part facet, part smooth: chunky, but not a grid of triangles */
  for(t=0;t<m;t++){k=wlIx[t]*3;var ql=Math.hypot(NN[k],NN[k+1],NN[k+2])||1;for(i=0;i<3;i++)na[t*3+i]=na[t*3+i]*(1-sm)+NN[k+i]/ql*sm;}
  rockGeo.attributes.position.needsUpdate=rockGeo.attributes.normal.needsUpdate=rockGeo.attributes.color.needsUpdate=true;
  rockGeo.computeBoundingSphere();rockGeo.boundingBox=null;
  wlPebbles(sec,F,turn);
}
/* exactly where a line from the middle of the rock leaves the surface. near: only the triangles facing one way are searched */
var wlNear=[];
function wlNearTo(ax,ay,az){var p=rockGeo.attributes.position.array,i;wlNear=[];for(i=0;i<p.length;i+=9){var x=p[i]+p[i+3]+p[i+6],y=p[i+1]+p[i+4]+p[i+7],z=p[i+2]+p[i+5]+p[i+8];if((x*ax+y*ay+z*az)/Math.hypot(x,y,z)>0.86)wlNear.push(i);}}
function wlSurf(x,y,z){
  var p=rockGeo.attributes.position.array,k,best=0;
  for(k=0;k<wlNear.length;k++){var i=wlNear[k],ax=p[i],ay=p[i+1],az=p[i+2],ux=p[i+3]-ax,uy=p[i+4]-ay,uz=p[i+5]-az,vx=p[i+6]-ax,vy=p[i+7]-ay,vz=p[i+8]-az,
    hx=y*vz-z*vy,hy=z*vx-x*vz,hz=x*vy-y*vx,d=ux*hx+uy*hy+uz*hz;if(Math.abs(d)<1e-9)continue;d=1/d;
    var a=-(ax*hx+ay*hy+az*hz)*d;if(a<-1e-4||a>1.0001)continue;var qx=-ay*uz+az*uy,qy=-az*ux+ax*uz,qz=-ax*uy+ay*ux,b=(x*qx+y*qy+z*qz)*d;if(b<-1e-4||a+b>1.0001)continue;
    var t=(vx*qx+vy*qy+vz*qz)*d;if(t>best)best=t;}
  return best||RR;
}
/* a crack: a strip that follows the surface exactly; the jagged line, the heat round it and the charring are drawn in its shader. P: list of [angle, height] */
function wlCrack(P,wid,len){
  var q=[],n=(P.length-1)*3,i,j,k,v=[],uv=[],g=new THREE.BufferGeometry(),pt=[],a=new THREE.Vector3(),b=new THREE.Vector3(),L=0,M=4;
  for(i=0;i<=n;i++){var u=i/3,s=Math.min(P.length-2,Math.floor(u)),f=u-s,aa=P[s][0]+(P[s+1][0]-P[s][0])*f,ly=(P[s][1]+(P[s+1][1]-P[s][1])*f)/(RR*0.62),h=Math.sqrt(Math.max(0.05,1-ly*ly));pt.push(new THREE.Vector3(h*Math.sin(aa),ly,-h*Math.cos(aa)));}
  for(i=0;i<=n;i++){a.subVectors(pt[Math.min(n,i+1)],pt[Math.max(0,i-1)]);b.crossVectors(a,pt[i]).normalize();if(i)L+=pt[i].distanceTo(pt[i-1])*RR;var row=[];
    for(j=0;j<=M;j++){var w=(j/M*2-1)*wid/RR,d=pt[i].clone().addScaledVector(b,w).normalize(),r=wlSurf(d.x,d.y,d.z)+0.012;row.push([d.x*r,d.y*r*0.62,d.z*r,L,j/M*2-1,i/n]);}q.push(row);}
  for(i=0;i<n;i++)for(j=0;j<M;j++)[q[i][j],q[i][j+1],q[i+1][j],q[i][j+1],q[i+1][j+1],q[i+1][j]].forEach(function(o){v.push(o[0],o[1],o[2]);uv.push(o[3],o[4],o[5]);});
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(v),3));g.setAttribute('cu',new THREE.BufferAttribute(new Float32Array(uv),3));return g;
}
function wlCrackMat(){
  var m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    uniforms:{T:{value:wlTex},c:{value:null},h:{value:0},t:fxT,pr:{value:0}},vertexShader:'attribute vec3 cu;varying vec3 u;void main(){u=cu;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:['varying vec3 u;uniform sampler2D T;uniform vec3 c;uniform float h,t,pr;','void main(){float a=texture2D(T,vec2(u.x*.16,.3)).r,b=texture2D(T,vec2(u.x*.55,.7)).r,d=texture2D(T,vec2(u.x*.3,u.y*.22+.1)).r;float y=u.y+(a-.5)*.75+(b-.5)*.42;float e=smoothstep(0.,.10,u.z)*(1.-smoothstep(.82,1.,u.z)),w=(.05+.10*b+.05*h)*e;',
      ' float g=abs(y),core=1.-smoothstep(w*.55,w+.02,g),hot=exp(-max(0.,g-w)*(6.5-2.*h))*e*(1.-smoothstep(.55,1.,abs(u.y))),ch=(1.-smoothstep(w,w+.26+.2*(d-.5),g))*e;float fl=.75+.25*sin(t*3.+u.x*2.)+.35*h*sin(t*31.+u.x*7.);float live=1.-smoothstep(.7,1.,pr);',
      ' vec3 o=(c*hot*.55+mix(c,vec3(1.,.97,.85),.55)*core*1.25)*fl*(.12+.88*live);gl_FragColor=vec4(o,clamp(ch*.75+core,0.,1.)*(1.-core*live));}'].join('\n')});
  m.color=new THREE.Color();m.uniforms.c.value=m.color;return m;
}
/* boulders, ice spires or slag lying on the surface, clear of the working face. One draw call. */
var wlStone=wlRockMat({color:0xffffff,vertexColors:true},0.3);
function wlPebbles(sec,F,turn){
  var i,im=wlPeb[sec],N=sec===1?26:70,R=wlSeed(611+sec*13+Math.round(turn*50)),up=new THREE.Vector3(0,1,0),n=new THREE.Vector3(),o=wlObj;
  if(!im){im=wlPeb[sec]=new THREE.InstancedMesh(sec===1?wlCrystal(0.3,1.5):wlChunk(sec*2+9,1).scale(0.42,0.42,0.42),wlStone,N);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;rock.add(im);}
  for(i=0;i<3;i++)if(wlPeb[i])wlPeb[i].visible=i===sec;
  for(i=0;i<N;i++){
    var d,k=0,best=-2,bi=0,j;do{d=wlDir(R);}while((d[2]<-0.45&&Math.abs(d[1])<0.75)&&(sec===1||i<12)&&k++<20);
    /* sit it on the real surface */
    var ca=Math.cos(turn),sa=Math.sin(turn),x0=d[0]*ca-d[2]*sa,z0=d[0]*sa+d[2]*ca;for(j=0;j<wlU.length;j+=3){var dt=x0*wlU[j]+d[1]*wlU[j+1]+z0*wlU[j+2];if(dt>best){best=dt;bi=j/3;}}
    n.set(d[0],d[1],d[2]);o.position.copy(n).multiplyScalar(F.r[bi]*RR*(sec===1?0.985:1));
    if(sec===1){n.x+=(R()-0.5)*0.9;n.z+=(R()-0.5)*0.9;n.normalize();o.quaternion.setFromUnitVectors(up,n);var h=0.35+R()*R()*0.95;o.scale.set(h*(0.8+R()*0.5),h/0.8,h);}
    else{o.rotation.set(R()*6,R()*6,R()*6);var q=i<12?0.5+R()*R()*1.4:0.10+R()*R()*0.45;o.scale.set(q,q*(0.7+R()*0.6),q*(0.8+R()*0.5));}
    o.updateMatrix();im.setMatrixAt(i,o.matrix);
  }
  im.instanceMatrix.needsUpdate=true;
}

/* bits of the asteroid drifting off into space (visual only for now) */
var debris=[],emitAcc=0,debrisM=null,ZEROM=new THREE.Matrix4().makeScale(0,0,0);
(function(){
  var dmat=wlRockMat({color:0x8a7867,vertexColors:true},0.5);
  var dg=wlChunk(31,1).scale(0.4,0.4,0.4);debrisM=new THREE.InstancedMesh(dg,dmat,56);debrisM.receiveShadow=true;debrisM.frustumCulled=false;W.add(debrisM);
  for(var i=0;i<56;i++){
    var m=new THREE.Object3D();m.visible=false;
    debris.push({m:m,on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,rx:0,ry:0,rz:0});
  }
})();
function spawnDebris(scatter,ox,oz){
  for(var i=0;i<debris.length;i++){
    var d=debris[i];if(d.on)continue;
    var a=rnd()*Math.PI*2,r=scatter?RR+1+rnd()*24:RR*0.98,sp=0.5+rnd()*2.2;
    d.x=Math.cos(a)*r;d.z=Math.sin(a)*r;d.y=(rnd()-0.5)*(scatter?16:1.2);
    var big=rnd()<0.08,sc=big?2.2+rnd()*1.6:0.6+rnd()*1.2;
    d.m.scale.set(sc,sc*(0.6+rnd()*0.5),sc);
    d.vx=Math.cos(a)*sp-Math.sin(a)*(rnd()-0.5)*0.8;d.vz=Math.sin(a)*sp+Math.cos(a)*(rnd()-0.5)*0.8;d.vy=(rnd()-0.5)*2.2;
    if(ox!==undefined){d.x=ox+(rnd()-0.5)*2;d.z=oz+(rnd()-0.5)*2;d.y=rnd()*2;d.vx=(rnd()-0.5)*9;d.vz=-2-rnd()*7;d.vy=(rnd()-0.2)*6;}
    d.rx=(rnd()-0.5)*1.4;d.ry=(rnd()-0.5)*1.4;d.rz=(rnd()-0.5)*1.4;
    d.on=true;d.m.visible=true;d.m.position.set(d.x,d.y,d.z);
    return;
  }
}
function updateDebris(dt,live){
  if(live){
    emitAcc+=dt*(0.5+0.5*TIER+t*0.01);
    while(emitAcc>=1){emitAcc-=1;spawnDebris(false);}
  }
  for(var i=0;i<debris.length;i++){
    var d=debris[i];if(!d.on)continue;
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;
    d.m.position.set(d.x,d.y,d.z);
    d.m.rotation.x+=d.rx*dt;d.m.rotation.y+=d.ry*dt;d.m.rotation.z+=d.rz*dt;
    if(Math.hypot(d.x,d.z)>70){d.on=false;d.m.visible=false;}
  }
  for(i=0;i<debris.length;i++){d=debris[i];if(d.on){d.m.updateMatrix();debrisM.setMatrixAt(i,d.m.matrix);}else debrisM.setMatrixAt(i,ZEROM);}
  debrisM.instanceMatrix.needsUpdate=true;
}
function scatterDebris(){
  for(var i=0;i<debris.length;i++){debris[i].on=false;debris[i].m.visible=false;}
  for(var j=0;j<16;j++)spawnDebris(true);
}
/* ---------- sectors ----------
   Everything that makes one place different from another is a number in this table. */
var wlRockTone=[0.5,0.38,0.28],wlSec=-1,WLS=[
  {bg:0x05060d,fog:[0x141c3e,38,210],sun:[0xffe0b8,2.3],rim:[0x5f9cff,1.0],hemi:[0x6f8cff,0x2a1c30,0.24],dome:0x9696a4,
   sky:['#070920','#0d1238','#130f38','#060716'],neb:['50,80,220','120,60,190','200,90,110','35,120,190'],
   dust:[0.8,0.9,1,1],belt:[0.055,0.05,0.3,0.2,0.15,0.17],rock:[[0.1,0,1.7,0.62],0x1c100a,0,0,0x3a5cff,0.10],bits:0x7a5438,stone:0x6b4a34,inc:0x7d5a42,
   gem:[0x0453d8,0x16b4ff,0xc8f6ff],seam:[1,0.6,0.1],seamHot:[1,0.95,0.7]},
  {bg:0x04161c,fog:[0x1b6a7c,46,250],sun:[0xfff4e2,1.75],rim:[0x2fd0d8,0.9],hemi:[0x7fd4ff,0x08303f,0.26],dome:0xa2b0b2,
   sky:['#04202a','#064650','#04303e','#021420'],neb:['30,180,170','20,120,160','90,210,190','10,80,130'],
   dust:[0.75,1,1,0.5],belt:[0.52,0.04,0.35,0.2,0.5,0.22],rock:[[0.07,0.5,0.7,0.30],0x9fe0f4,0x3fd8ff,0.0,0x30c8ff,0.3],bits:0x9fd6e6,stone:0x4aa6cc,inc:0x4f7f98,
   gem:[0x9a0a8c,0xff3f9e,0xffd9f0],seam:[1,0.5,0.05],seamHot:[1,0.92,0.6]},
  {bg:0x12040a,fog:[0x2c1430,42,230],sun:[0xffd0a8,2.4],rim:[0x8a5cff,1.15],hemi:[0x8a86c0,0x2a1014,0.30],dome:0xa89494,
   sky:['#1c0620','#3c0c28','#3c1012','#1a060c'],neb:['220,60,40','200,30,110','235,100,30','120,20,80'],
   dust:[1.3,0.5,0.14,0.35],belt:[0.99,0.05,0.12,0.1,0.10,0.10],rock:[[0.13,0.6,1.5,0.4],0x0a0405,0xff5410,1.05,0x7a50ff,0.16],bits:0x3a2e30,stone:0x2b2224,inc:0x4a3634,
   gem:[0x007a4a,0x12f08a,0xe0ffec],seam:[0.12,0.85,1],seamHot:[0.75,1,1]}
];
/* called when a level loads: dress the world for sector 0, 1 or 2. Asking for the same sector again costs nothing. */
function applySector(sec){
  sec=sec===1||sec===2?sec:0;sun.color.setHex(WLS[sec].sun[0]);sun.intensity=WLS[sec].sun[1];if(sec===wlSec)return;wlSec=sec;
  var q=WLS[sec],i,k,cc=new THREE.Color(),b=q.belt,r=q.rock,im,rl;
  scene.background.setHex(q.bg);scene.fog.color.setHex(q.fog[0]);scene.fog.near=q.fog[1];scene.fog.far=q.fog[2];
  sun.color.setHex(q.sun[0]);sun.intensity=q.sun[1];rim.color.setHex(q.rim[0]);rim.intensity=q.rim[1];wlHemi.color.setHex(q.hemi[0]);wlHemi.groundColor.setHex(q.hemi[1]);wlHemi.intensity=q.hemi[2];
  wlDome.material.uniforms.T.value=skyPaint(sec);
  wlSkyThings(sec);for(i=0;i<3;i++)if(wlSkyG[i])wlSkyG[i].visible=i===sec;
  wlDust=q.dust;
  var bg=wlBeltShapes(sec);
  for(k=0;k<3;k++){im=wlBelt[k];im.geometry=bg[k]||bg[1];rl=im.userData.rl;for(i=0;i<im.count;i++)im.setColorAt(i,cc.setHSL((b[0]+rl[i*3]*b[1])%1,b[2]*(0.5+rl[i*3+1]),b[4]+rl[i*3+2]*b[5]));im.instanceColor.needsUpdate=true;}
  if(sec===2&&!wlWreck)wlWreck=wlWrecks();if(wlWreck)wlWreck.visible=sec===2;
  var im0=inc[0].m.material;if(!im0.userData.wl){wlRockPatch(im0,0.36);im0.needsUpdate=true;}
  [rock.material,wlBeltM,wlStone,im0,debrisM.material].forEach(function(m){wlRockSet(m,r[0],r[1],r[2],r[3],r[4],r[5]);});
  rock.material.roughness=sec===1?0.46:0.95;rock.material.userData.wl.wDp.value=sec===1?0.16:0;
  /* scenery is dulled towards the sky and turns lazily; anything that can hit you keeps its colour and wears a hot rim */
  var bu=wlBeltM.userData.wl;bu.wFar.value=0.50;bu.wSp.value=CALM?0:0.35;bu.wSky.value.setHex([0x0c1024,0x04181c,0x160609][sec]);
  im0.userData.wl.wRim.value.setHex(0xff3a10).multiplyScalar(0.85);
  debrisM.material.color.setHex(q.bits);wlStone.color.setHex(q.stone);im0.color.setHex(q.inc);
  wlRockTone=[[0.50,0.37,0.27],[0.62,0.80,0.86],[0.30,0.20,0.19]][sec];
  wlGemTint(q);
}

