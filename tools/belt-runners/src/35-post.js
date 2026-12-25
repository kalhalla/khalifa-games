/* ---------- the finish: bright things glow, corners fall away, darks lean cool ----------
   The picture is drawn once at full size, then the glow is worked out on small copies (a quarter, an eighth, a sixteenth...), so all of it costs
   about one extra full-screen pass. If a phone struggles, govern() turns it off and the game draws straight to the screen. */
var POST=null,GRADE={value:new THREE.Vector4(1,1,1,0.55)};
function postInit(){
  if(!renderer.capabilities.isWebGL2)return null;
  var o={on:true,rt:null,b:[],w:0,h:0,cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),sc:new THREE.Scene()},tri=new THREE.BufferGeometry();
  tri.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  var vs='varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',mk=function(fs,u){return new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false});};
  o.q=new THREE.Mesh(tri,null);o.q.frustumCulled=false;o.sc.add(o.q);
  o.bright=mk('varying vec2 v;uniform sampler2D a;uniform vec2 p;vec3 g(vec2 o){vec3 c=texture2D(a,v+o*p).rgb;float m=max(c.r,max(c.g,c.b)),l=dot(c,vec3(.3,.55,.15)),k=mix(m,l,.55);return c*smoothstep(.62,1.,k);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}',{a:{value:null},p:{value:new THREE.Vector2()}});
  o.down=mk('varying vec2 v;uniform sampler2D a;uniform vec2 p;void main(){vec3 c=texture2D(a,v).rgb*4.;c+=texture2D(a,v+p*vec2(-1.,-1.)).rgb+texture2D(a,v+p*vec2(1.,-1.)).rgb+texture2D(a,v+p*vec2(-1.,1.)).rgb+texture2D(a,v+p).rgb;gl_FragColor=vec4(c/8.,1.);}',{a:{value:null},p:{value:new THREE.Vector2()}});
  o.up=mk('varying vec2 v;uniform sampler2D a,b;uniform vec2 p;void main(){vec3 c=texture2D(a,v+p*vec2(-2.,0.)).rgb+texture2D(a,v+p*vec2(2.,0.)).rgb+texture2D(a,v+p*vec2(0.,2.)).rgb+texture2D(a,v+p*vec2(0.,-2.)).rgb;c+=2.*(texture2D(a,v+p*vec2(-1.,1.)).rgb+texture2D(a,v+p*vec2(1.,1.)).rgb+texture2D(a,v+p*vec2(1.,-1.)).rgb+texture2D(a,v+p*vec2(-1.,-1.)).rgb);gl_FragColor=vec4(c/12.*.9+texture2D(b,v).rgb*.55,1.);}',{a:{value:null},b:{value:null},p:{value:new THREE.Vector2()}});
  o.fin=mk(['varying vec2 v;uniform sampler2D a,b;uniform vec4 gr;uniform float asp,t;',
    'float h(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
    'void main(){vec3 c=texture2D(a,v).rgb,g=texture2D(b,v).rgb;c=1.-(1.-min(c,1.))*(1.-min(g*gr.w,1.));',
    ' float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.07);c=mix(c,c*c*(3.-2.*c),.32);c*=mix(gr.rgb,vec3(1.),smoothstep(0.,.45,l));',
    ' vec2 d=(v-.5)*vec2(min(asp,1.35),min(1./asp,1.35));c*=1.-.62*smoothstep(.22,.95,dot(d,d)*1.55);',
    ' c+=(h(gl_FragCoord.xy+t)-.5)/160.;gl_FragColor=vec4(c,1.);}'].join('\n'),{a:{value:null},b:{value:null},gr:GRADE,asp:{value:1},t:{value:0}});
  return o;
}
function postSize(){
  var o=POST,v=renderer.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y,i,k;if(o.w===w&&o.h===h&&o.rt)return;o.w=w;o.h=h;if(o.rt)o.rt.dispose();o.b.forEach(function(r){r[0].dispose();if(r[1])r[1].dispose();});o.b=[];
  o.rt=new THREE.WebGLMultisampleRenderTarget(w,h,{format:THREE.RGBAFormat,generateMipmaps:false,stencilBuffer:true});o.rt.samples=4; /* asking for a stencil is what gets 24-bit depth: 16 is not enough, and skins fight with the hull beneath */
  for(i=0;i<5;i++){k=4<<i;var x=Math.max(2,Math.round(w/k)),y=Math.max(2,Math.round(h/k)),z={format:THREE.RGBAFormat,depthBuffer:false,generateMipmaps:false};o.b.push([new THREE.WebGLRenderTarget(x,y,z),i<4?new THREE.WebGLRenderTarget(x,y,z):null]);}
}
function postPass(m,a,to,b){var o=POST;o.q.material=m;m.uniforms.a.value=a.texture;if(m.uniforms.p)m.uniforms.p.value.set((m===o.bright?1:0.5)/a.width*(m===o.up?1:2)*0.5*(m===o.bright?2:1),(m===o.bright?1:0.5)/a.height*(m===o.up?1:2)*0.5*(m===o.bright?2:1));if(b)m.uniforms.b.value=b.texture;renderer.setRenderTarget(to);renderer.render(o.sc,o.cam);}
/* the one place a frame is drawn */
function draw(){
  renderer.info.autoReset=false;renderer.info.reset();fxT.value=camClock%600;
  if(POST===null)POST=postInit()||false;
  if(!POST||!POST.on){renderer.setRenderTarget(null);renderer.render(scene,cam);return;}
  postSize();var o=POST,B=o.b,i,sh=renderer.shadowMap.autoUpdate;
  renderer.setRenderTarget(o.rt);renderer.render(scene,cam);renderer.shadowMap.autoUpdate=false;
  postPass(o.bright,o.rt,B[0][0]);for(i=1;i<5;i++)postPass(o.down,B[i-1][0],B[i][0]);
  for(i=3;i>=0;i--)postPass(o.up,i===3?B[4][0]:B[i+1][1],B[i][1],B[i][0]);
  o.fin.uniforms.asp.value=o.w/o.h;o.fin.uniforms.t.value=(camClock*60%64)|0;postPass(o.fin,o.rt,null,B[0][1]);
  renderer.shadowMap.autoUpdate=sh;
}
