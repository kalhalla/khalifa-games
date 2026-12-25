/* ---------- one painted-metal-and-cloth material for everything people made: suits, tools, the ship, machines ----------
   Colour is per corner, and so is what it is made of: aM = (roughness, metalness, glow). So a whole suit, with cloth, rubber, steel and lit
   lamps, is a single draw. A thin rim of cold light picks people out against the dark. */
var kitRim={value:new THREE.Color(0x3a6cff)};
function kitMat(opt,rim){
  opt.vertexColors=true;opt.envMap=ENV;var m=new THREE.MeshStandardMaterial(opt);
  m.onBeforeCompile=function(sh){
    sh.uniforms.kRim=kitRim;
    sh.vertexShader='attribute vec3 aM;varying vec3 vM;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvM=aM;');
    sh.fragmentShader='varying vec3 vM;uniform vec3 kRim;\n'+sh.fragmentShader
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.x;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vM.y;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vM.z;{float rf=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=kRim*rf*rf*rf*'+(rim||0.5).toFixed(2)+';}');
  };
  m.customProgramCacheKey=function(){return 'kit'+(rim||0.5)+(opt.skinning?1:0);};
  return m;
}
/* materials by name: roughness, metalness, glow */
var KM={cloth:[0.82,0,0],shell:[0.32,0.05,0],rubber:[0.7,0,0],steel:[0.28,0.95,0],paint:[0.42,0.25,0],glass:[0.06,1,0],lamp:[0.4,0,2.2],dim:[0.4,0,0.9]};
/* a box with rounded edges: r the size of the round, n steps across it */
function kitBox(w,h,d,r,n){
  n=n||1;var s=2*n+1,g=new THREE.BoxGeometry(1,1,1,s,s,s),p=g.attributes.position,m=g.attributes.normal,i,k,H=[w/2-r,h/2-r,d/2-r],q=[0,0,0],c=[0,0,0];
  for(i=0;i<p.count;i++){
    q[0]=p.getX(i);q[1]=p.getY(i);q[2]=p.getZ(i);
    for(k=0;k<3;k++){var a=Math.round((q[k]+0.5)*s);c[k]=a<=n?-H[k]:H[k];q[k]=a<=n?a/n-1:(a-n-1)/n;}
    var l=Math.hypot(q[0],q[1],q[2])||1;for(k=0;k<3;k++)q[k]/=l;
    p.setXYZ(i,c[0]+q[0]*r,c[1]+q[1]*r,c[2]+q[2]*r);m.setXYZ(i,q[0],q[1],q[2]);
  }
  return g;
}
/* glue parts into one mesh. A part is {g, c:colour, k:material, m:matrix, b:bone or fn(x,y,z)->[bone,bone,mix], f:flat} */
function kitMerge(parts,skin){
  var n=0,i,j,k=0,P,N,C,M,SI,SW,cc=new THREE.Color(),v=new THREE.Vector3(),nm=new THREE.Matrix3(),o=new THREE.BufferGeometry();
  parts.forEach(function(q){if(q.g.index){var g=q.g.toNonIndexed();q.g.dispose();q.g=g;}if(q.f)q.g.computeVertexNormals();n+=q.g.attributes.position.count;});
  P=new Float32Array(n*3);N=new Float32Array(n*3);C=new Float32Array(n*3);M=new Float32Array(n*3);if(skin){SI=new Uint16Array(n*4);SW=new Float32Array(n*4);}
  for(i=0;i<parts.length;i++){
    var q=parts[i],a=q.g.attributes,km=q.k||KM.paint;var ac=a.color;cc.setHex(q.c===undefined?0xffffff:q.c);if(!q.raw){cc.r=Math.pow(cc.r,1.6);cc.g=Math.pow(cc.g,1.6);cc.b=Math.pow(cc.b,1.6);}if(q.m)nm.getNormalMatrix(q.m);
    for(j=0;j<a.position.count;j++,k++){
      v.fromBufferAttribute(a.position,j);if(q.m)v.applyMatrix4(q.m);P[k*3]=v.x;P[k*3+1]=v.y;P[k*3+2]=v.z;
      if(skin){var w=typeof q.b==='function'?q.b(v.x,v.y,v.z):[q.b||0,0,0];SI[k*4]=w[0];SI[k*4+1]=w[1];SW[k*4]=1-w[2];SW[k*4+1]=w[2];}
      v.fromBufferAttribute(a.normal,j);if(q.m)v.applyMatrix3(nm).normalize();N[k*3]=v.x;N[k*3+1]=v.y;N[k*3+2]=v.z;
      var sh=(q.s?q.s(P[k*3],P[k*3+1],P[k*3+2]):1)*(ac?ac.getX(j):1);C[k*3]=cc.r*sh;C[k*3+1]=cc.g*sh;C[k*3+2]=cc.b*sh;M[k*3]=km[0];M[k*3+1]=km[1];M[k*3+2]=km[2];
    }
    q.g.dispose();
  }
  var add=function(nme,arr,s){o.setAttribute(nme,new THREE.BufferAttribute(arr,s));};
  add('position',P,3);add('normal',N,3);add('color',C,3);add('aM',M,3);if(skin){add('skinIndex',SI,4);add('skinWeight',SW,4);}
  return o;
}
function kitTube(pts,r,seg,sides,closed){return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function(p){return new THREE.Vector3(p[0],p[1],p[2]);}),!!closed),seg||10,r,sides||6,!!closed);}
function kitLathe(prof,n){return new THREE.LatheGeometry(prof.map(function(q){return new THREE.Vector2(q[0],q[1]);}),n||14);}
