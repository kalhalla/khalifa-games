/* ---------- shapes for plants, stones and markers ---------- */
let hAt = () => 0, sunAt = () => 1; const kq0 = new THREE.Quaternion();
const PROPS = (() => {
  const rn = mulberry(11), rg = (a,b) => a+(b-a)*rn(), out = {};
  const geo = (P,N,C,B) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C,3)); if (B) g.setAttribute('aBend', new THREE.Float32BufferAttribute(B,1)); return g; };
  // a bush: leaf blades standing off a dome, darker inside than out
  const bush = (n, r, h, leaf, wd, lift, holes) => { const P=[],N=[],C=[],B=[]; for (let i = 0; i < n; i++) { const a = i*2.39996+rg(-.3,.3), v = Math.pow((i+.5)/n,.72), el = (1-v)*1.45, k = rg(.62,1), cx = Math.cos(a)*Math.cos(el)*r*k, cy = lift+Math.sin(el)*h*k, cz = Math.sin(a)*Math.cos(el)*r*k; if (holes && Math.sin(a*3+1)*Math.sin(el*5) > .75) continue;
      const nx = Math.cos(a)*Math.cos(el), ny = Math.sin(el)+.35, nz = Math.sin(a)*Math.cos(el), q = 1/Math.hypot(nx,ny,nz), dx = nx*q+rg(-.45,.45), dy = ny*q+rg(-.2,.5), dz = nz*q+rg(-.45,.45), l = leaf*rg(.7,1.3), t = a+rg(-1.2,1.2), wx = -Math.sin(t)*wd*rg(.7,1.2), wz = Math.cos(t)*wd, wy = rg(-.4,.4)*wd, sh = .42+.58*k*(.55+.45*(cy/(h+lift)));
      const bx = cx-dx*l*.35, by = Math.max(0,cy-dy*l*.35), bz = cz-dz*l*.35; P.push(bx-wx,by-wy,bz-wz, bx+wx,by+wy,bz+wz, cx+dx*l,cy+dy*l,cz+dz*l); for (let j = 0; j < 3; j++) N.push(nx*q,ny*q,nz*q); for (const c of [sh*.62,sh*.62,sh*1.15]) C.push(c,c,c); const b = cy/(h+lift); B.push(b*.7,b*.7,b); } return geo(P,N,C,B); };
  out.sage = bush(76,.62,.62,.27,.072,.10,true); out.tree = bush(120,.62,.95,.27,.11,.30,true);
  { const P=[],N=[],C=[],B=[]; for (let i = 0; i < 14; i++) { const a = i*2.4+rg(-.4,.4), r = rg(.01,.13), l = rg(.55,1), sp = rg(.12,.62), bx = Math.cos(a)*r, bz = Math.sin(a)*r, wx = -Math.sin(a)*.021, wz = Math.cos(a)*.021, mx = bx+Math.cos(a)*sp*l*.4, mz = bz+Math.sin(a)*sp*l*.4, tx = bx+Math.cos(a)*sp*l*1.15, tz = bz+Math.sin(a)*sp*l*1.15, my = l*.62, ty = l*(1-.35*sp);
      const tri = (...v) => { for (const [x,y,z,c,b] of v) { P.push(x,y,z); N.push(Math.cos(a)*.35,.93,Math.sin(a)*.35); C.push(c,c*(.97),c*.9); B.push(b); } }; const b0 = [bx-wx,0,bz-wz,.45,0], b1 = [bx+wx,0,bz+wz,.45,0], m0 = [mx-wx*.8,my,mz-wz*.8,.95,.5], m1 = [mx+wx*.8,my,mz+wz*.8,.95,.5]; tri(b0,b1,m0); tri(b1,m1,m0); tri(m0,m1,[tx,ty,tz,1.22,1]); }
    out.grass = geo(P,N,C,B); }
  // stones: chipped lumps, and flat broken slabs with their layers showing
  const chip = (g, f, sm) => { const p = (g.index ? g.toNonIndexed() : g).attributes.position, P=[],N=[],C=[]; const V = []; for (let i = 0; i < p.count; i++) V.push(f(p.getX(i),p.getY(i),p.getZ(i))); for (let i = 0; i < V.length; i += 3) { const [a,b,c] = [V[i],V[i+1],V[i+2]], ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]; let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; const q=1/(Math.hypot(nx,ny,nz)||1), t = .82+.3*rn(); for (const v of [a,b,c]) { P.push(...v); N.push(nx*q,ny*q,nz*q); const k = t*(.62+.42*clamp(v[1]*1.4+.3,0,1)); C.push(k,k,k); } } return geo(P,N,C); };
  const w3 = (x,y,z,s) => Math.sin(x*3.1+s)*Math.sin(y*2.7+s*2)*Math.sin(z*3.3-s);
  const cut = (x,y,z,pl) => { for (const [a,b,c,d] of pl) { const k = x*a+y*b+z*c-d; if (k > 0) { x -= a*k; y -= b*k; z -= c*k; } } return [x,y,z]; }, U3 = (a,b,c,d) => { const q = 1/Math.hypot(a,b,c); return [a*q,b*q,c*q,d]; };
  const pA = [U3(.2,1,.1,.42),U3(1,.3,.2,.60),U3(-.8,.5,.6,.58),U3(.1,.4,-1,.55),U3(-.5,.2,-.8,.66),U3(.5,.3,1,.62)], pB = [U3(.05,1,.04,.24),U3(1,.1,.35,.72),U3(-1,.05,.2,.66),U3(.15,.1,1,.55),U3(-.2,.15,-1,.6),U3(.7,.1,-.8,.7)];
  out.rockA = chip(new THREE.IcosahedronGeometry(1,1), (x,y,z) => { const k = .84+.22*w3(x,y,z,1.3); return cut(x*k,y*k*.8,z*k,pA).map((v,i) => i === 1 ? v+.1 : v); });
  out.rockB = chip(new THREE.IcosahedronGeometry(1,1), (x,y,z) => { const k = .92+.16*w3(x,y,z,4.1), b = 1+.10*Math.sign(Math.sin(y*13)); return cut(x*k*b,y*k*.55,z*k*b,pB).map((v,i) => i === 1 ? v+.12 : v); });
  out.rockC = chip(new THREE.IcosahedronGeometry(1,0), (x,y,z) => { const k = .86+.3*w3(x,y,z,2.2); return [x*k*1.1,y*k*.62+.12,z*k*.9]; });
  out.decal = new THREE.CircleGeometry(1,10).rotateX(-Math.PI/2);
  // markers, one metre square before they are stretched to size
  const box = (P,N,C,x0,x1,y0,y1,z0,z1,c) => { const g = new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2).toNonIndexed(); for (let i = 0; i < 36; i++) { P.push(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)); N.push(g.attributes.normal.getX(i),g.attributes.normal.getY(i),g.attributes.normal.getZ(i)); C.push(c.r,c.g,c.b); } };
  const wood = lin(0xa87d52), red = lin(0xd2381f), white = lin(0xf3ead8), dk = lin(0x7a5636);
  { const P=[],N=[],C=[]; box(P,N,C,-.32,.32,0,.70,-.32,.32,wood); box(P,N,C,-.33,.33,.70,.86,-.33,.33,white); box(P,N,C,-.33,.33,.86,1,-.33,.33,red); out.stake = geo(P,N,C); }
  for (const [name, dir] of [['boardL',-1],['boardR',1]]) { const P=[],N=[],C=[]; box(P,N,C,-.42,-.33,0,1,-.25,.15,dk); box(P,N,C,.33,.42,0,1,-.25,.15,dk); box(P,N,C,-.5,.5,.42,.97,.10,.34,white);
    for (const o of [-.27,.09]) for (const up of [1,-1]) { const y0 = .695, z = .35, a = [dir*(o-.02),y0+up*.25], b = [dir*(o+.15),y0+up*.25], c = [dir*(o+.33),y0], d = [dir*(o+.16),y0], t = (p,q,r) => { const cr = (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]); for (const v of cr > 0 ? [p,q,r] : [p,r,q]) { P.push(v[0],v[1],z); N.push(0,0,1); C.push(red.r,red.g,red.b); } }; t(a,b,c); t(a,c,d); }
    out[name] = geo(P,N,C); }
  return out;
})();
