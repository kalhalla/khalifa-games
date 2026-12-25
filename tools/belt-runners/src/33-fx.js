/* ---------- particles: sparks that streak the way they fly, soft dust, and paper confetti. One draw for all of it ----------
   kind 0 = spark (adds light), 1 = dust or gas (hides what is behind it a little), 2 = confetti */
var PN=520,pA=new Float32Array(PN*4),pV=new Float32Array(PN*4),pC=new Float32Array(PN*4),pl=new Float32Array(PN),pm=new Float32Array(PN),pb=new Float32Array(PN*3),pk=new Uint8Array(PN),ps=new Float32Array(PN),pi=0,fxT={value:0},pGeo=null;
(function(){
  var g=pGeo=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  [['pa',pA],['pv',pV],['pc',pC]].forEach(function(q){var a=new THREE.InstancedBufferAttribute(q[1],4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(q[0],a);});g.instanceCount=PN;
  var m=new THREE.ShaderMaterial({uniforms:{T:{value:wlTex}},transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation,
    vertexShader:['attribute vec4 pa,pv,pc;varying vec2 q;varying vec4 c;varying float k,s;',
      'void main(){q=position.xy;c=pc;k=floor(pv.w+.01);float r=fract(pv.w)*6.2832;s=r;vec4 m=modelViewMatrix*vec4(pa.xyz,1.);vec2 o;',
      ' if(k<.5){vec3 v=(modelViewMatrix*vec4(pv.xyz,0.)).xyz;float l=length(v.xy);vec2 d=l>.01?v.xy/l:vec2(1.,0.);float len=pa.w+l*.034;q.x*=len/pa.w;o=d*position.x*len+vec2(-d.y,d.x)*position.y*pa.w;s=len/pa.w;}',
      ' else{float w=pa.w;float sq=k>1.5?abs(cos(r*3.+pc.a*22.))*.9+.1:1.;float a=r+(k>1.5?pc.a*9.:pc.a*.6);vec2 z=position.xy*w*vec2(1.,sq);o=vec2(z.x*cos(a)-z.y*sin(a),z.x*sin(a)+z.y*cos(a));}',
      ' m.xy+=o;gl_Position=pa.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*m;}'].join('\n'),
    fragmentShader:['varying vec2 q;varying vec4 c;varying float k,s;uniform sampler2D T;',
      'void main(){if(k<.5){float x=max(0.,abs(q.x)-(s-1.));float d=x*x+q.y*q.y;float f=max(0.,1.-d);f*=f;float head=.35+.65*smoothstep(-s,s,q.x);gl_FragColor=vec4((c.rgb+vec3(.9)*f*f*c.a*c.a)*f*head*c.a,0.);}',
      ' else if(k<1.5){float d=length(q);float n=texture2D(T,q*.16+s*.31).r;float f=smoothstep(1.,.15,d+(.5-n)*.7)*c.a;float li=.72+.4*(q.x*.4+q.y*.6);gl_FragColor=vec4(c.rgb*li*f,f);}',
      ' else{float a=min(1.,c.a*4.);gl_FragColor=vec4(c.rgb*a*1.05,a);}}'].join('\n')});
  var o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=5;o.raycast=function(){};W.add(o);
})();
function emit(x,y,z,vx,vy,vz,life,r,g,b,size,kind){
  var i=pi;pi=(pi+1)%PN;kind=kind||0;
  pA[i*4]=x;pA[i*4+1]=y;pA[i*4+2]=z;pV[i*4]=vx;pV[i*4+1]=vy;pV[i*4+2]=vz;pV[i*4+3]=kind+Math.random()*0.98;
  pl[i]=pm[i]=life;pb[i*3]=r;pb[i*3+1]=g;pb[i*3+2]=b;pk[i]=kind;ps[i]=size||(kind?0.6:0.075);
}
function burst(x,y,z,n,sp,life,r,g,b){
  for(var i=0;i<n;i++){
    var a=Math.random()*Math.PI*2,e=(Math.random()-0.5)*Math.PI,m=sp*(0.3+Math.random()*1.3);
    emit(x,y,z,Math.cos(a)*Math.cos(e)*m,Math.sin(e)*m,Math.sin(a)*Math.cos(e)*m,life*(0.5+Math.random()*0.9),r,g,b,0.05+Math.random()*0.06);
  }
}
/* a cloud of dust. In vacuum it spreads and thins; it never billows back */
function puffs(x,y,z,n,sp,size,r,g,b,life){for(var i=0;i<n;i++){var a=Math.random()*6.283,e=(Math.random()-0.5)*2.4,m=sp*(0.25+Math.random()),q=0.8+Math.random()*0.35;emit(x,y,z,Math.cos(a)*Math.cos(e)*m,Math.sin(e)*m,Math.sin(a)*Math.cos(e)*m,(life||1.1)*(0.6+Math.random()*0.8),r*q,g*q,b*q,size*(0.6+Math.random()*0.8),1);}}
function updParticles(dt){
  for(var i=0;i<PN;i++){
    var j=i*4;if(pl[i]<=0){if(pA[j+3]!==0)pA[j+3]=0;continue;}
    pl[i]-=dt;if(pl[i]<=0){pA[j+3]=0;continue;}
    pA[j]+=pV[j]*dt;pA[j+1]+=pV[j+1]*dt;pA[j+2]+=pV[j+2]*dt;
    var k=pl[i]/pm[i],d=pk[i]===1?Math.exp(-1.6*dt):Math.exp(-0.9*dt);pV[j]*=d;pV[j+1]*=d;pV[j+2]*=d;
    pA[j+3]=pk[i]===1?ps[i]*(0.45+1.5*(1-k*k)):ps[i]*(pk[i]===2?1:(0.4+0.6*k));
    if(pk[i]===0){/* white hot, then its own colour, then a dull ember */var q=0.35+0.65*k;pC[j]=pb[i*3]*(0.6+0.4*k);pC[j+1]=pb[i*3+1]*q;pC[j+2]=pb[i*3+2]*q*q;pC[j+3]=Math.min(1,k*1.6);}
    else{pC[j]=pb[i*3];pC[j+1]=pb[i*3+1];pC[j+2]=pb[i*3+2];pC[j+3]=pk[i]===1?0.42*k*Math.min(1,(1-k)*9):k;}
  }
  pGeo.attributes.pa.needsUpdate=pGeo.attributes.pv.needsUpdate=pGeo.attributes.pc.needsUpdate=true;
}

/* ---------- jets: every pack nozzle and the ship's two engines, in one draw. Soft at the edges, brightest at the throat ---------- */
var JETN=8,jets=(function(){
  var g=new THREE.CylinderGeometry(1,1,1,14,10,true).rotateX(-Math.PI/2).translate(0,0,0.5),p=g.attributes.position,i;
  var heat=new THREE.InstancedBufferAttribute(new Float32Array(JETN*4),4);g.setAttribute('jc',heat);
  var m=new THREE.ShaderMaterial({uniforms:{t:fxT,T:{value:wlTex}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:['attribute vec4 jc;varying vec3 N,E;varying float v,u;varying vec4 c;uniform float t;',
      'void main(){v=position.z;u=atan(position.y,position.x);c=jc;float w=(.62+1.15*v)*pow(1.-v,.62)+.02;w*=1.+.07*sin(v*17.-t*42.+jc.w*9.);vec3 q=vec3(position.xy*w,v);vec4 m=modelViewMatrix*instanceMatrix*vec4(q,1.);E=normalize(m.xyz);N=normalize(mat3(modelViewMatrix)*(mat3(instanceMatrix)*vec3(position.xy,.25*v)));gl_Position=projectionMatrix*m;}'].join('\n'),
    fragmentShader:['varying vec3 N,E;varying float v,u;varying vec4 c;uniform float t;uniform sampler2D T;',
      'void main(){float f=abs(dot(normalize(N),normalize(E)));float n=texture2D(T,vec2(u*.16,v*.35-t*1.9+c.w)).r;float body=pow(f,1.6)*pow(1.-v,1.25)*(.55+.9*n);float core=pow(f,5.)*pow(1.-v,2.6);float sh=.5+.5*cos(v*26.);core*=.7+.5*sh;',
      ' gl_FragColor=vec4(c.rgb*body*.62+vec3(1.,.93,.82)*core*c.r*.9,1.);}'].join('\n')});
  var o=new THREE.InstancedMesh(g,m,JETN);o.frustumCulled=false;o.raycast=function(){};o.renderOrder=4;W.add(o);o.userData.c=heat;return o;
})(),jetQ=new THREE.Quaternion(),jetZ=new THREE.Vector3(0,0,1),jetS=new THREE.Vector3(),jetM=new THREE.Matrix4();
function setJet(k,pos,dir,rad,len,r,g,b){jetQ.setFromUnitVectors(jetZ,dir);jetS.set(rad,rad,Math.max(0.0001,len));jetM.compose(pos,jetQ,jetS);jets.setMatrixAt(k,jetM);jets.userData.c.setXYZW(k,r,g,b,k*0.37);}
