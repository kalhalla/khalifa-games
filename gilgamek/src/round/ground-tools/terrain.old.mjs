// The ground of a battle: a height field of fluted cliffs standing out of pale sand, grown from the same circles the rules use
// for rock, so what looks like a cliff is a cliff. Sim x runs to world -z and sim y to world -x.
import * as T from 'three'
import {F,MESAS} from './sim.mjs'
const {sin,cos,abs,min,max,hypot,floor,sqrt,exp,atan2}=Math
const fr=v=>v-floor(v),h2=(x,y)=>fr(sin(x*127.1+y*311.7)*43758.5453),sm=(a,b,v)=>{v=min(1,max(0,(v-a)/(b-a)));return v*v*(3-2*v)}
const vn=(x,y)=>{const i=floor(x),j=floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const p=h2(i,j),q=h2(i+1,j),r=h2(i,j+1),s=h2(i+1,j+1);return p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b}
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.1+7,y*2.1+3)*.3+vn(x*4.3+1,y*4.3+9)*.15
const ridge=v=>1-abs(v*2-1)
// open ground: nearly flat, with a long slow swell
export const base=(x,z)=>.4*sin(z*.021+x*.017)+.18*sin(x*.034-z*.027)
// height and look of the ground at a sim position: [height, cliff 0-1, flow x, flow y, top 0-1]
const out=[0,0,0,0,0]
function shape(x,y,rocks,rim,rimH){
 let wsum=0,fx=0,fy=0,D=99,hs=0,hw=0
 const wx=x+(fbm(x*.085+3,y*.085)-.5)*2.6,wy=y+(fbm(x*.085,y*.085+17)-.5)*2.6
 // every rock nearby pulls on one shared outline, so rocks that touch run together into a ridge
 const one=(d,qx,qy,h)=>{if(d>12)return;const k=1.8,u=max(0,min(1,.5+.5*(D-d)/k));D=D+(d-D)*u-k*u*(1-u)
  const w=exp(-max(-4,d)*.75)+1e-6;fx+=qx*w;fy+=qy*w;wsum+=w;const hv=exp(-max(-6,d)*.3)+1e-6;hs+=h*hv;hw+=hv}
 for(const [mx,my,r,kind,h] of rocks){const dx=wx-mx,dy=wy-my,l=hypot(dx,dy)||.01;if(l>r+12)continue;one(l-r,mx+dx/l*r,my+dy/l*r,h)}
 // the rim of the field: high ground all round
 const ex=abs(x)-(F.W/2+max(12,rim)),ey=abs(y)-(F.H/2+rim),e=max(ex,ey)
 if(e>-12){const side=ey>ex;one(-e+(fbm(x*.05,y*.05+40)-.5)*15,side?wx:Math.sign(x)*(F.W/2+12),side?Math.sign(y)*(F.H/2+rim):wy,min(rimH,x<-F.W/2-6?8:99))}
 if(D>10){out[0]=0;out[1]=0;out[2]=x;out[3]=y;out[4]=0;return out}
 const qx=fx/wsum,qy=fy/wsum
 // buttresses and gullies: grooves that keep their place along the foot and run straight down the face, strong here and faint there
 const big=vn(qx*.17+5,qy*.17+2),mid=ridge(vn(qx*.5+9,qy*.5)),fine=ridge(vn(qx*1.25,qy*1.25+31)),amp=.35+1.1*vn(qx*.12+60,qy*.12)
 const g=(big-.5)*2.6+((mid-.5)*1.7+(fine-.5)*.75)*amp,h=hs/hw*(.72+.55*fbm(x*.045+3,y*.045)),d=D+g*.85+.9
 // sand fan, then a near-vertical wall that leans back a little towards a flat, broken top
 const fan=.17*(1-sm(-1.5,8,d))**2,wall=sm(.8,-1.25,d+(mid-.5)*.5),lean=sm(-1,-4,d+(big-.5)*2)
 out[0]=h*(fan+(1-.2)*(.8*wall+.2*lean)*(1-.0));out[1]=wall*(1-sm(-1.6,-2.5,d));out[2]=qx;out[3]=qy;out[4]=sm(-1.5,-2.4,d);return out
}
const NX=180,NZ=320,EX=(u)=>90*u+150*u**5,EZ=(v)=>158*v+150*v**5
let field=null
const inv=(f,t)=>{let a=-1,b=1;for(let i=0;i<18;i++){const m=(a+b)/2;if(f(m)<t)a=m;else b=m}return (a+b)/2}
let ix=null,iz=null;const STEP=.5,LX=96,LZ=164
// ground height under a world point, from the drawn surface
export function groundAt(x,z){
 if(!field)return base(x,z)
 const u=(x+LX)/STEP,v=(z+LZ)/STEP;if(u<0||v<0||u>=ix.length-1||v>=iz.length-1)return base(x,z)
 const i=floor(u),j=floor(v),a=ix[i]+(ix[i+1]-ix[i])*(u-i),b=iz[j]+(iz[j+1]-iz[j])*(v-j),p=floor(a),q=floor(b),s=a-p,t=b-q,k=q*(NX+1)+p
 return (field[k]*(1-s)+field[k+1]*s)*(1-t)+(field[k+NX+1]*(1-s)+field[k+NX+2]*s)*t
}
// how high a flyer has to be over a sim position to clear the rock around it
export function clearance(x,y){let h=0;for(const [mx,my,r,kind] of MESAS){const d=hypot(x-mx,y-my)-r;if(d<9)h=max(h,(kind===2?8.5:kind===4?3:5+r*.62)*sm(9,1,d))}return h}
export function buildTerrain(mat,P){
 const rocks=MESAS.filter(m=>m[3]===0).map(([x,y,r,k])=>[x,y,r+.4,k,4+r*.62])
 if(!ix){ix=[];iz=[];for(let x=-LX;x<=LX;x+=STEP)ix.push(min(NX-.001,(inv(EX,x)+1)/2*NX));for(let z=-LZ;z<=LZ;z+=STEP)iz.push(min(NZ-.001,(inv(EZ,z)+1)/2*NZ))}
 const n=(NX+1)*(NZ+1),p=new Float32Array(n*3),c=new Float32Array(n*3),w=new Float32Array(n*4),h=new Float32Array(n)
 for(let j=0,k=0;j<=NZ;j++)for(let i=0;i<=NX;i++,k++){
  const x=EX(i/NX*2-1),z=EZ(j/NZ*2-1),o=shape(-z,-x,rocks,P.rim,P.rimH)
  let y=base(x,z)+o[0]
  // tops are broken, stepped ground; the floor has low drifts
  if(o[4]>0)y+=o[4]*((fbm(x*.17,z*.17)-.45)*3.4+(vn(x*.42,z*.42)>.55?.55:0)+(vn(x*.8+4,z*.8)>.6?.3:0));else y+=(1-o[1])*(fbm(x*.05+2,z*.1)-.5)*.32
  h[k]=y;p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z;w[k*4]=o[2];w[k*4+1]=o[3];w[k*4+2]=o[1];w[k*4+3]=o[4]
  c[k*3]=min(1,o[0]/14);c[k*3+1]=0;c[k*3+2]=0}
 const idx=new Uint32Array(NX*NZ*6);let m=0
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+NX+1
  // cut each square along its flatter diagonal so the flutes stay clean
  if(abs(h[a]-h[b+1])<abs(h[a+1]-h[b])){idx[m++]=a;idx[m++]=b;idx[m++]=b+1;idx[m++]=a;idx[m++]=b+1;idx[m++]=a+1}
  else{idx[m++]=a;idx[m++]=b;idx[m++]=a+1;idx[m++]=a+1;idx[m++]=b;idx[m++]=b+1}}
 const at={position:new T.BufferAttribute(p,3),color:new T.BufferAttribute(c,3),flow:new T.BufferAttribute(w,4)},whole=new T.BufferGeometry();whole.setAttribute('position',at.position);whole.setIndex(new T.BufferAttribute(idx,1));whole.computeVertexNormals();at.normal=whole.attributes.normal
 // tiles that share one set of vertices, so the camera and the shadow only draw the ground they can see
 field=h;const group=new T.Group();group.name='Mars_ground';const CX=6,CZ=8,sx=NX/CX,sz=NZ/CZ
 for(let b=0;b<CZ;b++)for(let a=0;a<CX;a++){const t=new Uint32Array(sx*sz*6);for(let r=0;r<sz;r++)t.set(idx.subarray(((b*sz+r)*NX+a*sx)*6,((b*sz+r)*NX+(a+1)*sx)*6),r*sx*6)
  const g=new T.BufferGeometry();for(const n in at)g.setAttribute(n,at[n]);g.setIndex(new T.BufferAttribute(t,1))
  const box=new T.Box3();for(const r of [0,sz>>1,sz])for(const q of [0,sx>>1,sx]){const k=(b*sz+r)*(NX+1)+a*sx+q;box.expandByPoint(new T.Vector3(p[k*3],p[k*3+1],p[k*3+2]))}box.min.y=-4;box.max.y=32;g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const m=new T.Mesh(g,mat);m.renderOrder=2;let top=0;for(let r=0;r<=sz;r++)for(let q=0;q<=sx;q++)top=Math.max(top,c[((b*sz+r)*(NX+1)+a*sx+q)*3]);if(top>.03)m.layers.enable(1);group.add(m)}
 group.dispose=()=>{for(const m of group.children)m.geometry.dispose()};return group
}
