/*@@*/LIGHTS
  // one sun for everything. The rider dims when he rides into the shade of a wall
  U.uIn.value = V.cave; U.uTime.value = (U.uTime.value+dt)%3000; U.uRider.value.set(W.x, R.y, W.z);
  { const lt = sunAt(W.x, R.y+1.1, W.z)*(1-V.cave); V.sun = V.sun === undefined ? lt : V.sun+(lt-V.sun)*ease(12); }
  sun.color.copy(U.uSunC.value); sun.intensity = V.sun; hemi.color.copy(U.uAmb.value); hemi.groundColor.copy(U.uGnd.value).multiplyScalar(.8); hemi.intensity = mix(1.05, .62, V.cave); if (V.cave > .01) { hemi.color.lerp(WARM, V.cave*.85); hemi.groundColor.lerp(WARM, V.cave*.6); }
/*@@*/SHADE
  // straight below him, faintly, so height can be read in the air. The real shadow falls away from the sun
  const gy = H(s)+side(s, R.d, W.x, W.z), hgt = Math.max(0, R.y-gy); shade.visible = !inGap(s) && !X.on;
  shade.position.set(W.x, gy+berm(s,R.d)+.06, W.z); shade.rotation.set(slope(s), -W.h, Math.atan(berm(s,R.d+.5)-berm(s,R.d-.5)), 'YXZ'); { const k = smooth(26,2,hgt); shade.scale.setScalar(mix(2.3,1.25,k)); shade.scale.x *= .5; M.shade.opacity = mix(.20,.56,k); }
/*@@*/DUSTMAT
const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms:DU, transparent:true, depthWrite:false,
  vertexShader: BEND + `attribute vec4 aV; attribute vec4 aT; uniform float uNow, uPx; uniform vec3 uRider; varying float vA, vH, vR, vK;
    void main(){ float t = uNow-aT.x, k = t/aT.y; vH = aT.w; vFlat = position; vSD = aSD; vK = k; vR = fract(aT.x*7.31+aV.x*3.7)*6.28;
      if (t < 0. || k > 1.) { gl_Position = vec4(0.,0.,9.,1.); gl_PointSize = 0.; return; }
      float drag = mix(2.6, .5, vH); vec3 p = position + aV.xyz*(1.-exp(-drag*t))/drag; p.y += aV.w*t*t*.5; p.xz += vec2(.5,.35)*t*t*(1.-vH);
      vec4 mv = viewMatrix*vec4(bend(p, vec3(0.)),1.); gl_Position = projectionMatrix*mv;
      vec4 rv = viewMatrix*vec4(uRider+vec3(0.,1.1,0.),1.); float clearOf = mix(max(smoothstep(.7,2.6,length(mv.xy/mv.z-rv.xy/rv.z)*-rv.z), step(mv.z,rv.z-.3)), 1., vH);   // never in front of him
      gl_PointSize = min(240., aT.z*mix(1.+3.6*sqrt(k), 1., vH)*uPx/max(.6,-mv.z)); vA = (1.-k)*(1.-k*.5)*smoothstep(0.,.08,k)*smoothstep(1.2,4.2,-mv.z)*mix(.10,1.,clearOf);
      vec4 fr = projectionMatrix*vec4(mv.xy, min(mv.z+(1.-vH)*aT.z*(1.+3.6*sqrt(max(k,0.)))*1.1, -.5), 1.); gl_Position.z = fr.z/fr.w*gl_Position.w; }`,
  fragmentShader: `uniform sampler2D uSoft; uniform vec3 uDust, uSunC, uAmb, uGnd; uniform float uDim, uLit, uIn; varying float vA, vH, vR, vK; varying vec3 vFlat; varying vec2 vSD;
    void main(){ vec2 q = gl_PointCoord-.5; float r = length(q)*2.; if (r > 1.) discard; vec2 p = mat2(cos(vR),-sin(vR),sin(vR),cos(vR))*q;
      if (vH > .5) { vec3 c = uDust*(uAmb*.6+uSunC*(.15+.5*step(q.y*.7+q.x*.5,0.))*uLit)*.62*uDim; float e = max(abs(p.x)*1.5+abs(p.y)*.6, abs(p.y)*1.7); if (e > .55 || vA < .05) discard; gl_FragColor = vec4(c, 1.); }
      else { float n = texture2D(uSoft, p*.34+vR).r*.6+texture2D(uSoft, p*.9+vR*2.).g*.4, body = 1.-smoothstep(.10, 1., r+(n-.5)*.9), lit = .55+.45*clamp(.5-q.y*1.1-q.x*.5+(n-.5)*1.4,0.,1.);
        gl_FragColor = vec4(mix(uDust, vec3(1.), .16)*mix(mix(uAmb*.80+uGnd*.40, uAmb*.55, uLit)+uSunC*.42*lit*uLit, vec3(1.,.74,.50)*.75*lit, uIn), body*vA*mix(mix(.24,.44,uLit),.24,uIn)*smoothstep(.22,.55,n+(1.-vK)*.18)); }
      #include <tonemapping_fragment>
      #include <encodings_fragment>
    }` }));
/*@@*/PICTURE
// the last things before the picture is taken: where the camera is, how low the horizon sits, and the rider's shadow
caster(bike); caster(man); const dip = { v:.2 }, mid3 = new THREE.Vector3();
let thin = 0, thinT = 0;
function relief(ms) {                              // still slow after dropping the sharpness: fewer plants, then no cast shadow
  if (F.pr > 1.05 || R.mode !== 'ride') { thinT = 0; return; } thinT = thinT*.97+ms*.03; if (thin < 2 && F.n > 90*(thin+1) && thinT > 22) { thin++; thinT = 0; F.n = 0; if (thin > 1) noShadow = true; }
}
function picture() {
  U.uEye.value.copy(cam.position); dome.position.copy(cam.position); dome.updateMatrixWorld();
  const c = Math.max(.0015, V.curve||.01), up = Math.max(1, Math.min(16, cam.position.y-R.y+1.2)), want = clamp(Math.acos(1/(1+c*up))*.92, .07, .34); dip.v += (want-dip.v)*(manual ? .05 : .035); SKYU.uDip.value = dip.v;
  if (V.cave < .9) { mid3.copy(X.on ? J.torso.getWorldPosition(mid3) : bike.position); const sep = X.on ? 3.2 : 1.75, h = Math.max(0, R.y-H(R.s)); castShadow(mid3, sep, (1+Math.min(3, h*.12))/SHN); U.uOut.value = (1-V.cave)*clamp(1.05-h*.012,.45,1); } else U.uShK.value = 0;
  buttes(); renderer.render(scene, cam);
}
/*@@*/WARM
const WARM = lin(0xffd2a0);
/*@@*/CLOTH
{ // rounded shading inside one colour, a crease where the colour changes or the shape turns sharply
    const ix = bytes(HERO.i, Uint16Array), F0 = new Float32Array(ix.length), by = new Map(), N = new Float32Array(p.length), key = i => p[i*3]+','+p[i*3+1]+','+p[i*3+2];
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i]*3, b = ix[i+1]*3, c = ix[i+2]*3, ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2]; F0[i] = uy*vz-uz*vy; F0[i+1] = uz*vx-ux*vz; F0[i+2] = ux*vy-uy*vx; for (const v of [ix[i],ix[i+1],ix[i+2]]) { const k = key(v); if (!by.has(k)) by.set(k, []); by.get(k).push(i); } }
    const own = {}; for (let i = 0; i < ix.length; i += 3) for (const v of [ix[i],ix[i+1],ix[i+2]]) (own[v] = own[v] || []).push(i);
    for (const v in own) { let x = 0, y = 0, z = 0; for (const i of own[v]) { x += F0[i]; y += F0[i+1]; z += F0[i+2]; } let l = Math.hypot(x,y,z)||1; x /= l; y /= l; z /= l; let X1 = x*l, Y1 = y*l, Z1 = z*l; for (const i of by.get(key(v))) { const q = Math.hypot(F0[i],F0[i+1],F0[i+2])||1, d = (F0[i]*x+F0[i+1]*y+F0[i+2]*z)/q; if (d > .55) { X1 += F0[i]; Y1 += F0[i+1]; Z1 += F0[i+2]; } } l = Math.hypot(X1,Y1,Z1)||1; N[v*3] = X1/l; N[v*3+1] = Y1/l; N[v*3+2] = Z1/l; }
    g.setAttribute('normal', new THREE.BufferAttribute(N,3)); }
/*@@*/MARKS
{ const c = document.createElement('canvas'), w = c.width = 64, h = c.height = 512, x = c.getContext('2d'), im = x.createImageData(w,h), n1 = wrapN(512,40), n2 = wrapN(512,170); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = Math.min(i, w-1-i)/w*2.4+(n1(i*4,j)-.5)*.5, f = Math.min(j,h-1-j)/40+(n1(i*3,j+90)-.5)*.8, arrow = Math.abs(((j+Math.abs(i-w/2)*1.5)%128)/128-.5) > .16 ? 1 : 0; im.data[k++] = im.data[k++] = im.data[k++] = 255; im.data[k++] = 255*clamp(Math.min(e,f)*4,0,1)*arrow*(.62+.38*smooth(.25,.5,n2(i*6,j*2))); }
  x.putImageData(im,0,0); M.mark.map = new THREE.CanvasTexture(c); M.mark.needsUpdate = true; }
