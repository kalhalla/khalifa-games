// The ground of a battle: a height field of fluted cliffs standing out of pale sand, grown from the same circles the rules use
// for rock, so what looks like a cliff is a cliff. Sim x runs to world -z and sim y to world -x.
// Where units stand it stays close to flat: dunes, crater lips, stream beds and shelves of under a metre, and nothing under a
// building. Past the edge of the field it is free: a rim that wanders, stepped behind, broken by valleys, with buttes and craters beyond.
import * as T from 'three'
import {F,MESAS} from './sim.mjs'
const {sin,cos,abs,min,max,hypot,floor,sqrt,exp,atan2}=Math
const fr=v=>v-floor(v),sm=(a,b,v)=>{v=min(1,max(0,(v-a)/(b-a)));return v*v*(3-2*v)}
// value noise from a table of 256 x 256 random numbers: ten times quicker than hashing with sines
const TB=(()=>{const t=new Float32Array(65536);let s=20261224;for(let i=0;i<65536;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;t[i]=s/4294967296}return t})()
const vn=(x,y)=>{const i=floor(x),j=floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);const i0=i&255,i1=(i+1)&255,j0=(j&255)<<8,j1=((j+1)&255)<<8,p=TB[j0|i0],q=TB[j0|i1],r=TB[j1|i0],s=TB[j1|i1];return p+(q-p)*a+(r-p)*b+(p-q-r+s)*a*b}
const fbm=(x,y)=>vn(x,y)*.55+vn(x*2.1+7,y*2.1+3)*.3+vn(x*4.3+1,y*4.3+9)*.15
const ridge=v=>1-abs(v*2-1)
// open ground: nearly flat, with a long slow swell
export const base=(x,z)=>.4*sin(z*.021+x*.017)+.18*sin(x*.034-z*.027)
const HW=F.W/2,HH=F.H/2
// the smooth line through a road's guide points, a point every few metres: [x, y]
export const smooth=(R,st=3)=>{const o=[],q=(a,c,b)=>{const n=max(2,Math.ceil((hypot(c[0]-a[0],c[1]-a[1])+hypot(b[0]-c[0],b[1]-c[1]))/st));for(let i=0;i<n;i++){const t=i/n,u=1-t;o.push([u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1]])}}
 let a=R[0];for(let i=1;i<R.length-1;i++){const e=i===R.length-2?R[i+1]:[(R[i][0]+R[i+1][0])/2,(R[i][1]+R[i+1][1])/2];q(a,R[i],e);a=e}if(R.length===2)q(a,[(a[0]+R[1][0])/2,(a[1]+R[1][1])/2],R[1]);o.push(R[R.length-1]);return o}
// a coarse map of how far every spot is from something (roads, streams, buildings), up to 26 m: stamped once, then read by every vertex
const GC=3,GX0=-314,GY0=-246,GNX=210,GNY=165
class Near{constructor(){this.d=new Float32Array(GNX*GNY).fill(26)}
 stamp(x,y,r=0){const R=26+r,i0=max(0,floor((x-R-GX0)/GC)),i1=min(GNX-1,floor((x+R-GX0)/GC)),j0=max(0,floor((y-R-GY0)/GC)),j1=min(GNY-1,floor((y+R-GY0)/GC));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=hypot(GX0+i*GC-x,GY0+j*GC-y)-r,k=j*GNX+i;if(q<this.d[k])this.d[k]=q}return this}
 line(L){for(const [x,y] of smooth(L,4))this.stamp(x,y);return this}
 at(x,y){const u=(x-GX0)/GC,v=(y-GY0)/GC,i=floor(u),j=floor(v);if(i<0||j<0||i>GNX-2||j>GNY-2)return 26;const a=u-i,b=v-j,k=j*GNX+i,d=this.d;return (d[k]*(1-a)+d[k+1]*a)*(1-b)+(d[k+GNX]*(1-a)+d[k+GNX+1]*a)*b}}
// what lies beyond the field, grown from the place's own numbers: buttes and mesas [x, y, r, 0, height] and craters [x, y, r]
function outland(P,key){
 let q=(key*2654435761>>>0)||1;const r=()=>((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296),rocks=[],craters=[],tall=P.rimH>15?1.25:1
 const spot=(m,i)=>{for(let n=0;n<40;n++){const x=i%5<3?HW+m+r()*120:-300+r()*600,y=i%5<3?-150+r()*300:i%5===3?HH+m+r()*110:-235+r()*470;if(abs(x)>HW+m||abs(y)>HH+m)return [x,y]}return [220,0]}
 // a mesa is several rounds run together, long in one direction, so no two have the same outline
 for(let i=0;i<20;i++){const [x,y]=spot(46,i),a=r()*6.283,R=6+r()*r()*17,n=1+floor(r()*4),h=min((9+r()*17)*tall,x<-HW?9:99);for(let k=0;k<n;k++)rocks.push([x+cos(a)*k*R*1.1+(r()-.5)*R*.7,y+sin(a)*k*R*1.1+(r()-.5)*R*.7,R*(1-.16*k),0,h*(1-.12*k)])}
 // stumps and fallen towers close outside the rim
 for(let i=0;i<20;i++){const side=r()<.7,s=r()<.5?-1:1,R=2.5+r()*r()*7,x=side?-130+r()*270:s*(HW+16+R+r()*22),y=side?s*(HH+P.rim+5+R+r()*26):-90+r()*180;rocks.push([x,y,R,0,min(3+r()*9*tall,x<-HW?6:99)])}
 for(let i=0;i<9;i++){const [x,y]=spot(36,i);craters.push([x,y,9+r()*r()*24])}
 return {rocks,craters}
}
// height and look of the cliffs at a sim position: [height, cliff 0-1, flow x, flow y, top 0-1]
const out=[0,0,0,0,0]
// one cliff: d metres outside its outline (negative inside), qx qy the nearest point of the outline, h its height, soft 1 far away where the mesh is coarse
function cliff(d,qx,qy,h,x,y,soft){
 // buttresses and gullies: grooves that keep their place along the foot and run straight down the face, strong here and faint there
 const big=vn(qx*.17+5,qy*.17+2),mid=ridge(vn(qx*.5+9,qy*.5)),fine=ridge(vn(qx*1.25,qy*1.25+31)),amp=(.35+1.1*vn(qx*.12+60,qy*.12))*(1-soft)
 const g=(big-.5)*2.6+((mid-.5)*1.7+(fine-.5)*.75)*amp,D=d+g*.85+.9
 // sand fan, then a near-vertical wall that leans back a little; big rocks carry a second step, set back, before the flat broken top
 const fan=min(.17,2/h)*(1-sm(-1.5,8,D))**2,wall=sm(.7,-.85-soft*3,D+(mid-.5)*.5),lean=sm(-1,-3,D+(big-.5)*2),st=sm(-3.4,-4.4-soft*3,D+(big-.5)*3+(mid-.5)*1.2),two=h>8?.32:0
 out[0]=h*(.72+.55*fbm(x*.045+3,y*.045))*(fan+(1-two)*(.76*wall+.1*lean)+two*.86*st);out[1]=max(wall*(1-sm(-1.6,-2.5,D)),two?st*(1-sm(-4.9,-5.8,D+(big-.5)*3)):0);out[2]=qx;out[3]=qy;out[4]=two?max(sm(-1.5,-2.4,D)*(1-sm(-3,-3.7,D)),sm(-5,-6,D)):sm(-1.5,-2.4,D)
}
// D, Q: the shared outline of everything near a spot. Rocks that touch run together into a ridge
let D=99,fx=0,fy=0,ws=0,hs=0,hw=0
const one=(d,qx,qy,h)=>{const k=1.8,u=max(0,min(1,.5+.5*(D-d)/k));D=D+(d-D)*u-k*u*(1-u);const w=exp(-max(-4,d)*.75)+1e-6;fx+=qx*w;fy+=qy*w;ws+=w;const hv=exp(-max(-6,d)*.3)+1e-6;hs+=h*hv;hw+=hv}
function gather(x,y,wx,wy,L){for(const m of L){const dx=wx-m[0],dy=wy-m[1],R=m[2]+12;if(dx>R||dx<-R||dy>R||dy<-R)continue;const l=hypot(dx,dy)||.01;if(l<R)one(l-m[2],m[0]+dx/l*m[2],m[1]+dy/l*m[2],m[4])}}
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
export function clearance(x,y){let h=0;for(let i=0;i<MESAS.length;i++){const [mx,my,r,kind]=MESAS[i],d=hypot(x-mx,y-my)-r;if(d<9)h=max(h,(kind===2?8.5:kind===4?3:tall[i]||5+r*.62)*sm(9,1,d))}return h}
// heights of the rocks, which come first in MESAS
let tall=[]
export function buildTerrain(mat,P){
 const look=P.look||{dune:.6,dir:.3},key=P.rocks.reduce((a,m)=>a*31+m[0]*7+m[1]|0,17)>>>0,of=key%97
 const inner=MESAS.filter(m=>m[3]===0),flip=inner.length&&P.rocks.length&&inner[0][1]!==P.rocks[0][1]?-1:1
 const rocks=inner.map(([x,y,r,k],i)=>[x,y,r+.4,k,P.rocks[i]?.[3]||4+r*.62]),land=outland(P,key||1)
 const roads=new Near(),beds=new Near(),built=new Near(),gouge=new Near(),fl=L=>flip<0?L.map(([x,y])=>[x,-y]):L
 for(const R of P.roads)roads.line(fl(R));for(const c of P.channels||[])beds.line(fl(c.p));if(P.furrow)gouge.line(fl(P.furrow));if(P.runway)roads.line(fl([[P.runway[0],P.runway[1]],[P.runway[2],P.runway[3]]]))
 for(const [x,y,r,k] of MESAS)if(k)built.stamp(x,y,r);for(const [x,y,r] of P.pads)built.stamp(x,y*flip,r);built.stamp(112,0,13)
 const bw=(P.channels?.[0]?.w||10)/2,pits=(P.craters||[]).map(([x,y,r])=>[x,y*flip,r]),ca=cos(look.dir),sa=sin(look.dir),canyon=P.rimH>15
 if(!ix){ix=[];iz=[];for(let x=-LX;x<=LX;x+=STEP)ix.push(min(NX-.001,(inv(EX,x)+1)/2*NX));for(let z=-LZ;z<=LZ;z+=STEP)iz.push(min(NZ-.001,(inv(EZ,z)+1)/2*NZ))}
 const n=(NX+1)*(NZ+1),p=new Float32Array(n*3),c=new Float32Array(n*3),w=new Float32Array(n*4),h=new Float32Array(n)
 for(let j=0,k=0;j<=NZ;j++)for(let i=0;i<=NX;i++,k++){
  const wz=EZ(j/NZ*2-1),wX=EX(i/NX*2-1),x=-wz,y=-wX,eo=max(abs(x)-HW,abs(y)-HH),dr=roads.at(x,y),db=beds.at(x,y),far=sm(30,75,eo)
  // --- slight relief on open ground
  let rel=0
  {const pat=sm(.36,.62,vn(x*.021+of,y*.021+4))*look.dune*(1+far*4),ph=(x*ca+y*sa)/(12.5+far*22)+vn(x*.035+9,y*.035+of)*2.6,t=fr(ph),crest=t<.7?sm(0,.7,t):1-sm(.7,1,t)
   rel+=pat*(crest-.4)*(.35+.5*vn(x*.07,y*.07+40))*1.05*sm(3,9,dr)
   // shelves of harder ground along the edges, one step up, with a ragged front
   const sh=eo+(fbm(x*.05+of,y*.05)-.5)*30;rel+=.62*sm(-5.2,-3.4,sh)*sm(6,10,dr)}
  for(const [a,b,r] of eo>30?land.craters:pits){const dx=x-a,dy=y-b;if(abs(dx)>r*2||abs(dy)>r*2)continue;const u=hypot(dx,dy)/r*(1+(vn(x*.3+a,y*.3)-.5)*.22),big=eo>30?r*.16:.85;if(u<2)rel=rel*sm(.7,1.5,u)+big*((u<1?-.95*(1-u*u):0)+.8*exp(-(((u-1.04)/(u<1?.13:.3))**2))*(.55+.8*vn(x*.22+7,y*.22+a)))}
  if(db<25){const bank=db+(vn(x*.13,y*.13+of)-.5)*3.4;rel=rel*sm(bw*.5,bw*1.3,bank)-(.8+far*4)*(1-sm(bw*.62,bw*.62+2.2+far*8,bank))+.16*sm(bw*1.7,bw,bank)*sm(bw*.7,bw,bank)}
  if(P.furrow){const g=gouge.at(x,y)+(vn(x*.3,y*.3)-.5)*1.8;rel=rel*sm(5,11,g)-.75*(1-sm(1.5,4.6,g))+.75*exp(-(((g-6.4)/1.7)**2))}
  rel*=sm(.6,5,built.at(x,y));if(eo<6)rel=min(.85,max(-.85,rel))
  // --- rock: the outcrops of the field and the rim
  D=99;fx=fy=ws=hs=hw=0;const soft=sm(10,60,eo)
  const wx=x+(fbm(x*.085+3,y*.085)-.5)*2.6,wy=y+(fbm(x*.085,y*.085+17)-.5)*2.6
  gather(x,y,wx,wy,rocks)
  // the rim wanders outward in bays, sinks away in places, and opens where a road or a stream goes through
  const ex=abs(x)-(HW+max(12,P.rim)),ey=abs(y)-(HH+P.rim),side=ey>ex
  let e=max(ex,ey),top2=-99
  if(e>-12){const open=min(dr-(side?7:9),db-bw-3),lie=(vn(x*.0145+of,y*.0145+7)-(canyon?.2:.47))*105+(vn(x*.05,y*.05+of)-.5)*16,bay=(canyon?20:30)*sm(.4,.85,vn(x*.021+3,y*.021+of))+7*vn(x*.075+of,y*.075)
   // behind the rim the high ground is broken into separate tables by the same wandering outline
   e=min(e-bay,lie+(1-sm(0,30,e))*(canyon?30:8));const hr=min(P.rimH*(.6+.8*vn(x*.013+40,y*.013+of)),x<-HW-6?7:99)*sm(0,14,open+6)
   const d=-e+(fbm(x*.05,y*.05+40)-.5)*13+max(0,4-open);if(hr>1.2)one(d,side?wx:Math.sign(x)*(HW+12)+(wx-Math.sign(x)*(HW+12))*soft,side?Math.sign(y)*(HH+P.rim)+(wy-Math.sign(y)*(HH+P.rim))*soft:wy,hr);top2=e-13-16*vn(x*.045,y*.045+of)}
  let H=0,cl=0,qx=x,qy=y,tp=0
  if(D<10){cliff(D,fx/ws,fy/ws,hs/hw,x,y,soft);H=out[0];cl=out[1];qx=out[2];qy=out[3];tp=out[4]}
  // a second tier behind the first
  if(top2>-10&&x>-HW-6){const h2=P.rimH*(.5+.5*vn(x*.024+7,y*.024+of))*sm(.34,.55,vn(x*.013+of,y*.013+60))*sm(4,20,min(dr,db-bw));if(h2>1.5){const cx=side?x:Math.sign(x)*(HW+40),cy=side?Math.sign(y)*(HH+40):y;cliff(-top2,cx,cy,h2,x,y,soft);H+=out[0];if(out[1]>cl){cl=out[1];qx=cx;qy=cy}tp=min(1,tp+out[4])*(1-out[1])}}
  // buttes and mesas standing on the plain or on the high ground behind
  if(eo>-10){D=99;fx=fy=ws=hs=hw=0;gather(x,y,wx,wy,land.rocks);if(D<10){cliff(D,fx/ws,fy/ws,hs/hw,x,y,soft*.7);H+=out[0];if(out[1]>cl){cl=out[1];qx=out[2];qy=out[3]}tp=max(tp*(1-out[1]),out[4])}}
  let yy=base(wX,wz)+H+rel*(1-sm(.5,2,H))
  // tops are broken, stepped ground; the floor has low drifts
  if(tp>0)yy+=tp*((fbm(x*.17,y*.17)-.45)*3.4+(vn(x*.42,y*.42)>.55?.55:0)+(vn(x*.8+4,y*.8)>.6?.3:0))*(1-soft*.4);else yy+=(1-cl)*(fbm(x*.1+2,y*.05)-.5)*.32
  h[k]=yy;p[k*3]=wX;p[k*3+1]=yy;p[k*3+2]=wz;w[k*4]=qx;w[k*4+1]=qy;w[k*4+2]=cl;w[k*4+3]=tp
  c[k*3]=min(1,H/14)}
 tall=rocks.map(m=>m[4]*1.15+1)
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
  const k0=b*sz*(NX+1)+a*sx,k1=k0+sz*(NX+1)+sx;let lo=1e9,hi=-1e9;for(let r=0;r<=sz;r++)for(let q=0;q<=sx;q++){const y=h[k0+r*(NX+1)+q];lo=min(lo,y);hi=max(hi,y)}
  const box=new T.Box3(new T.Vector3(p[k0*3],lo,p[k0*3+2]),new T.Vector3(p[k1*3],hi,p[k1*3+2]));g.boundingBox=box;g.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const m=new T.Mesh(g,mat);m.renderOrder=2;let top=0;for(let r=0;r<=sz;r++)for(let q=0;q<=sx;q++)top=Math.max(top,c[((b*sz+r)*(NX+1)+a*sx+q)*3]);if(top>.03)m.layers.enable(1);group.add(m)}
 group.dispose=()=>{for(const m of group.children)m.geometry.dispose()};return group
}
