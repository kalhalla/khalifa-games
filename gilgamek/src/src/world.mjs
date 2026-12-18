import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,max,min}=Math,TAU=2*PI
let rng=10288
export const r=()=>((rng=Math.imul(1664525,rng)+1013904223>>>0)/4294967296)
const vec=(x,y,z)=>new T.Vector3(x,y,z),C=c=>new T.Color(c)
export function ground(x,z){
 let d=abs(x),v=max(0,min(1,(d-17)/46))
 return .27*sin(z*.16+x*.082)+.16*sin(x*.27-z*.093)+.06*sin(z*.34+x*.357)+.039*cos(x*.85-z*.16)+v*v*(5.65+2.7*cos(z*.135+x*.162)+2.8*sin(x*.12-z*.048)+1.37*sin(.5*z-.06*x))
}
export function buffer(p,c,i){
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 if(i)g.setIndex(i);g.computeVertexNormals();return g
}
export function slab(rings,X,Z,col,n=12){
 let p=[],c=[],f=[],j=0,angles=[],rad=[]
 for(let i=0;i<n;i++){let a=TAU*(i+.48*r())/n;angles.push([cos(a),sin(a)]);rad.push(.79+.37*r())}
 for(let [y,w,d,shade,off=0] of rings){
  for(let i=0;i<n;i++){
   let [u,v]=angles[i],a=rad[i],b=col.clone().multiplyScalar(shade*(.9+r()*.19))
   p.push(X+u*w*a+off,y+w*(.052*u+.021*v)+.07*r(),Z+v*d*a);c.push(b.r,b.g,b.b)
   let k=i+j,h=(i+1)%n+j
   if(j)f.push(k-n,k,h,h,h-n,k-n)
  }
  j+=n
 }
 for(let i=1;i<n-1;i++)f.push(j-n,j-n+i+1,j-n+i)
 return buffer(p,c,f).toNonIndexed()
}
export function land(scene,materials){
 let p=[],c=[],idx=[],n=178
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){
  let u=(j/n-.5)*2,v=(i/n-.5)*2, x=53*u+108*u**5+.225*(r()-.5),z=72*v+97*v**5+13+.235*(r()-.5)
  let y=ground(x,z)+(.028+Math.max(0,abs(x)-15)*.004)*(r()-.5)
  p.push(x,y,z)
  let tone=.949+.05*r()+.053*sin(x*.26+z*.09)+.036*sin(z*.5+x*.07)
  let q=C(0xd6794d).multiplyScalar(tone)
  c.push(q.r,q.g,q.b)
  let a=i*(n+1)+j;if(i<n&&j<n)idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2)
 }
 let terrain=new T.Mesh(buffer(p,c,idx),materials.sand);terrain.name='Elysium_Dry_Wash';scene.add(terrain)
 let list=[]
 function save(key,mat){let mesh=new T.Mesh(mergeGeometries(list),mat);mesh.name=key;scene.add(mesh);list=[]}
 // distant broken crater wall, two rings of weathered mesas
 for(let i=0;i<115;i++){
  let a=i*2.4,w=7+r()*23,h=6+r()*26,dist=i<48?128+r()*35:72+r()*41
  let x=dist*cos(a),z=14+(dist+10)*sin(a),k=.26+.55*r()
  h*=i<48?1.17:.74
  list.push(slab([[-4,w*1.4,w*1.28,.52],[h*.32,w,w,.78],[h*.44,w*.78,w*.84,1],[h*.52,w*k,w*.67,.87],[h*.91,w*k*.91,w*.626,1.14],[h,w*k*.832,w*.54,1.15]],x,z,C(i<48?0x884036:0xa54d37),12))
 }
 // rock strata in middle distance
 for(let s of [-1,1])for(let i=0;i<38;i++){
 let x=s*(33+31*r()),z=r()*173-78
 if((x<0&&abs(z-26)<13)||(x>0&&abs(z-6)<20))continue
 let w=3+r()*11,h=4+r()**2*17,off=w*(r()-.5)*.53,y=ground(x,z)-1.6
 let rows=[[-2,w*1.38,w*1.6,.69],[y+h*.211,w,w*1.113,.859],[y+h*.38,w*.71,w*.79,1.052,off]]
 for(let [h1,k,col] of [[.43,.666,.83],[.57,.62,.99],[.64,.615,1.15],[.73,.55,.71],[.76,.53,1.06],[.93,.47,1],[1,.401,1.48]])rows.push([y+h*h1,k*w,(k+.1)*w,col,off])
 list.push(slab(rows,x,z,C(r()>.5?0x984633:0xb85838),9))
 }
 save('Noctis_strata',materials.rock)
 // flat wadi, scattered scree with small dark shadows
 let shade=[]
 for(let i=0;i<2100;i++){
  let x=r()*88-44,z=r()*145-60,y=ground(x,z)
  let w=(.031+.243*r()**4)*(abs(x)<17?.86:1+6*r())
  if(i<85&&abs(x)>16)w*=1.7
  let h=w*(.28+.735*r()),d=w*(.54+1.1*r())
  let a=C([0x772f27,0xa54e34,0x934030,0xb45438,0x59272a,0x713631][i%6])
  list.push(slab([[y-w*.37-.041,w,d,.48],[y+h*.45,w*.8,d*.78,1],[y+h*.83,w*.441,d*.51,1.32,.156*w]],x,z,a,5))
  if(w>.18){let g=new T.CircleGeometry(w*1.17,7).rotateX(-PI/2);g.scale(1,1,d/w);g.translate(x-.39*h,y+.022,z-.266*h);shade.push(g)}
 }
 save('Haematite_and_basalt',materials.rock)
 let sh=new T.Mesh(mergeGeometries(shade),new T.MeshBasicMaterial({transparent:true,opacity:.26,color:0x481f33,depthWrite:false}))
 sh.name='Scree_shade';scene.add(sh)
 function add(g,col,x,y,z){if(g.index)g=g.toNonIndexed();g.deleteAttribute('uv');let cs=[],c=C(col)
 for(let i=0;i<g.attributes.position.count;i++)cs.push(c.r,c.g,c.b)
 g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.translate(x,y,z);list.push(g)}
 const box=(x,y,z,w,h,d,c)=>add(new T.BoxGeometry(w,h,d),c,x,y,z)
 const cy=(x,y,z,a,b,h,c)=>add(new T.CylinderGeometry(a,b,h,10),c,x,y,z)
 let copper=0x9d6656,clay=0xc88b67,slate=0x463b49,bone=0xf4dab2
 for(let [x,z,f] of [[-62,27,1],[72,-5,.78],[7,94,.78]]){
  for(let i=0;i<7;i++){
   let w=f*(37-i*4.39),y=(i*3.7+3)*f
   box(x,y,z,w,4.12*f,.855*w,i%2?copper:clay);box(x,y+1.722*f,z,w+.61,.35,w*.862,slate)
   for(let s of [-1,1]){for(let j=-3;j<=3;j++){
    box(x+s*.503*w,y+.231,z+w*.11*j,.2,.469,w*.067,slate)
    box(x+w*.135*j,y+.231,z+s*w*.428,w*.09,.469,.21,slate)
   }}
  }
  for(let i=0;i<9;i++){
   let a=x+f*(r()-.5)*9,b=z+(r()-.5)*6,h=4.5+r()*8
   cy(a,25*f+h/2,b,.062,.242,h,slate);cy(a,25*f+h,b,.11,.11,.798,0xf86a34)
  }
  for(let i=0;i<12;i++){
   let a=TAU*i/12,xx=x+cos(a)*25,zz=z+sin(a)*24,hh=ground(xx,zz)
   cy(xx,hh+.91,zz,4.2,4.4,2,copper)
   add(new T.SphereGeometry(4,10,5,0,TAU,0,PI/2),bone,xx,hh+1.8,zz)
  }
 }
 for(let s of [-1,1]){
  let x=34*s
  box(x,7.9,7,1.061,.782,120,slate);box(x,8.26,7,1.25,.219,120,clay)
  for(let i=-6;i<=7;i++){
   let z=9*i
   cy(x,3.35,z,.52,.959,8.7,copper)
   box(x,7.264,z,1.435,.619,2.642,clay)
   if(i%3==0){cy(x,9,z,.058,.079,1.83,slate);cy(x,9.887,z,.11,.11,.295,0xff845b)}
  }
 }
 // small striped navigation pylons
 for(let j=0;j<17;j++){
  let x=j%2?20.2:-20.4,z=j*6.2-40, y=ground(x,z)
  cy(x,y+.582,z,.192,.363,1.24,slate)
  for(let k=0;k<4;k++)cy(x,y+1.36+.345*k,z,.134,.137,.35,k%2?bone:0xb33120)
  cy(x,y+2.681,z,.122,.109,.32,0xff8534)
 }
 save('Uruk_colony_and_maglev',materials.rock)
}
