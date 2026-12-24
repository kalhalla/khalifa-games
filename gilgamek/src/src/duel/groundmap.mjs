// Paints what lies flat on the sand into one picture laid over the field: worn roads, tracks and footpaths that lead somewhere, broken
// paving, stream beds, craters, spills, cables, the footings of buildings long gone, and sand blown back over all of it.
import {F,BASES,MESAS} from './sim.mjs'
import {KIND} from './places.mjs'
import {smooth} from './terrain.mjs'
export const MARGIN=20
const SIZE=2560,PX=SIZE/(F.W+MARGIN*2),{sin,cos,abs,min,max,hypot,atan2,floor,round,PI}=Math,TAU=PI*2
// a soft round spot, stamped wherever something fades out: much cheaper than a gradient each
const spots={}
function spot(col){if(spots[col])return spots[col];const s=document.createElement('canvas');s.width=s.height=64;const c=s.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,`rgba(${col},1)`);g.addColorStop(.45,`rgba(${col},.62)`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(0,0,64,64);return spots[col]=s}
export function paintGround(P,flip,canvas=document.createElement('canvas')){
 const W=canvas.width=SIZE,H=canvas.height=round((F.H+MARGIN*2)*PX),c=canvas.getContext('2d'),s=flip?-1:1,look=P.look||{dune:.6,dir:.3,wash:[.7,.45,.32],stone:.8}
 let q=P.rocks.reduce((a,m)=>a*31+m[0]*7+m[1]|0,17)>>>0;const r=()=>((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296),pick=a=>a[floor(r()*a.length)]
 c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,W,H);c.setTransform(PX,0,0,PX*s,(F.W/2+MARGIN)*PX,H/2);c.lineCap='round';c.lineJoin='round'
 // a wandering value between -1 and 1 along a line
 const tab=Array.from({length:512},()=>r()*2-1),wob=t=>{const i=floor(t),f=t-i,u=f*f*(3-2*f);return tab[i&511]*(1-u)+tab[(i+1)&511]*u}
 const rocks=MESAS.map(m=>[m[0],m[1]*s,m[2],m[3]]),clearAt=(x,y,d)=>rocks.every(m=>{const a=m[0]-x,b=m[1]-y,l=m[2]+d;return a*a+b*b>l*l})
 const soft=(col,x,y,w,h,ang,al)=>{c.save();c.translate(x,y);c.rotate(ang);c.globalAlpha=al;c.drawImage(spot(col),-w,-h,w*2,h*2);c.restore()}
 const path=(R,off=0)=>{c.beginPath();for(let i=0;i<R.length;i++){const a=R[max(0,i-1)],b=R[min(R.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,x=R[i][0]-(b[1]-a[1])/l*off,y=R[i][1]+(b[0]-a[0])/l*off;i?c.lineTo(x,y):c.moveTo(x,y)}}
 const line=(R,w,col,off=0,dash)=>{path(R,off);c.lineWidth=w;c.strokeStyle=col;if(dash)c.setLineDash(dash);c.stroke();if(dash)c.setLineDash([])}
 // a line that is worn away here and there: keep is how much of it is left
 const worn=(R,w,col,off,keep,run=5)=>{const k0=r()*400;let on=[];const go=()=>{if(on.length>2)line(on,w,col);on=[]};for(let i=0;i<R.length;i++){const a=R[max(0,i-1)],b=R[min(R.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1;if(wob(k0+i/run)*.5+.5<keep)on.push([R[i][0]-(b[1]-a[1])/l*off,R[i][1]+(b[0]-a[0])/l*off]);else go()}go()}
 // a strip with crumbling sides: rag is how far the edge wanders, bite how deep the odd piece missing goes
 const ribbon=(R,w,rag,bite,col,tail=0)=>{const A=[],B=[],k0=r()*500,n=R.length;for(let i=0;i<R.length;i++){const a=R[max(0,i-1)],b=R[min(R.length-1,i+1)],l=hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l
   const t=tail?min(1,.25+min(i,n-1-i)/tail):1;for(const [L,g,z] of [[A,1,0],[B,-1,91]]){const o=w/2*t+rag*(.55*wob(k0+z+i*.19)+.45*wob(k0+z+i*.83))-bite*max(0,wob(k0+z+i*.31)-.45)*1.9;L.push([R[i][0]+nx*o*g,R[i][1]+ny*o*g])}}
  c.beginPath();A.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));for(let i=B.length-1;i>=0;i--)c.lineTo(B[i][0],B[i][1]);c.closePath();c.fillStyle=col;c.fill()}
 // an uneven patch; add leaves the path open so several can be filled as one
 const blob=(x,y,R,ry,ang,rag,n=14,add)=>{if(!add)c.beginPath();const k0=r()*400,ca=cos(ang),sa=sin(ang);for(let i=0;i<=n;i++){const a=(i%n)/n*TAU,d=1+rag*wob(k0+(i%n)*1.3),u=cos(a)*R*d,v=sin(a)*ry*d,X=x+u*ca-v*sa,Y=y+u*sa+v*ca;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.closePath()}
 const crack=(x,y,a,n,st,w,col)=>{c.beginPath();c.moveTo(x,y);for(let i=0;i<n;i++){a+=(r()-.5)*1.5;x+=cos(a)*st*(.5+r());y+=sin(a)*st*(.5+r());c.lineTo(x,y)}c.lineWidth=w;c.strokeStyle=col;c.stroke()}
 // paving that has shifted: a loose net of slabs in a turned frame. keep(u,v) from 0 to 1 is the chance that a slab is still there
 const paving=(x,y,w,h,ang,size,keep,tone=0)=>{c.save();c.translate(x,y);c.rotate(ang);const nx=max(1,round(w/size)),ny=max(1,round(h/size)),g=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)g.push([(i/nx-.5)*w+(r()-.5)*size*.34,(j/ny-.5)*h+(r()-.5)*size*.34])
  const lots=[[],[],[],[]];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(r()>keep((i+.5)/nx*2-1,(j+.5)/ny*2-1))continue;const k=j*(nx+1)+i;lots[floor(r()*4)].push([g[k],g[k+1],g[k+nx+2],g[k+nx+1]])}
  lots.forEach((L,t)=>{c.beginPath();for(const Q of L){const cut=r()<.4?floor(r()*4):-1,e=.2+r()*.3;let on=0;const to=(X,Y)=>on++?c.lineTo(X,Y):c.moveTo(X,Y);Q.forEach((p,i)=>{if(i!==cut)return to(p[0],p[1]);for(const o of [Q[(i+3)%4],Q[(i+1)%4]])to(p[0]+(o[0]-p[0])*e,p[1]+(o[1]-p[1])*e)});c.closePath()}c.fillStyle=(tone?['rgba(148,124,114,.92)','rgba(136,112,104,.94)','rgba(158,133,120,.9)','rgba(126,104,98,.94)']:['rgba(186,154,132,.8)','rgba(172,140,120,.82)','rgba(200,168,143,.74)','rgba(158,128,111,.8)'])[t];c.fill();c.lineWidth=.17;c.strokeStyle='rgba(84,58,52,.55)';c.stroke()});c.restore()}
 // --- the lie of the land: stains, pale fans, wind ripples
 const wash=look.wash.map(v=>round(v*255)).join()
 for(let i=0;i<24;i++){const x=(r()-.5)*(F.W+30),e=r()<.6,y=e?(r()<.5?-1:1)*(50+r()*36):(r()-.5)*110;soft(wash,x,y,16+r()*34,7+r()*15,look.dir+(r()-.5)*.9,.3+r()*.36)}
 for(let i=0;i<9;i++)soft('255,238,206',(r()-.5)*F.W,(r()-.5)*F.H,12+r()*26,5+r()*9,look.dir+(r()-.5)*.7,.2+r()*.22)
 {const across=look.dir+PI/2;for(let i=0;i<30+60*look.dune;i++){const x=(r()-.5)*(F.W+20),y=(r()-.5)*(F.H+20),n=4+floor(r()*7),L=5+r()*12,gap=1+r()*.7,k0=r()*300;if(!clearAt(x,y,2))continue
  for(let j=0;j<n;j++){const l=L*(.5+.5*sin((j+.7)/n*PI)),bx=x+cos(look.dir)*j*gap,by=y+sin(look.dir)*j*gap;for(const [o,col,w] of [[0,'rgba(140,80,50,.32)',.36],[.38,'rgba(255,242,216,.42)',.32]]){c.beginPath();for(let t=0;t<=8;t++){const u=(t/8-.5)*l,z=wob(k0+u*.16+j*.12)*1.7+o,X=bx+cos(across)*u+cos(look.dir)*z,Y=by+sin(across)*u+sin(look.dir)*z;t?c.lineTo(X,Y):c.moveTo(X,Y)}c.lineWidth=w;c.strokeStyle=col;c.stroke()}}}}
 const stone=(x,y,w)=>{c.fillStyle='rgba(92,50,40,.5)';c.fillRect(x-w*.3,y-w*.2,w*1.5,w*1.2);c.fillStyle=r()<.5?'rgba(176,112,76,.95)':'rgba(214,160,118,.95)';c.fillRect(x-w*.5,y-w*.5,w,w*.8)}
 // --- mud that dried and split
 const mud=(x,y,w,h,sz)=>{const nx=round(w/sz),ny=round(h/sz),at=(i,j)=>[x+(i/nx-.5)*w+tab[(i*17+j*53)&511]*sz*.42,y+(j/ny-.5)*h+tab[(i*71+j*29)&511]*sz*.42];c.beginPath();for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const u=i/nx*2-1,v=j/ny*2-1;if(u*u+v*v+tab[(i*7+j*13)&511]*.3>.95)continue;const a=at(i,j);for(const b of [at(i+1,j),at(i,j+1)])if(r()<.82){c.moveTo(a[0],a[1]);c.lineTo((a[0]+b[0])/2+(r()-.5)*sz*.25,(a[1]+b[1])/2+(r()-.5)*sz*.25);c.lineTo(b[0],b[1])}}c.lineWidth=.26;c.strokeStyle='rgba(96,52,42,.66)';c.stroke()}
 if(P.mud){const [x,y,w,h]=P.mud;for(const [k,a] of [[1.06,.24],[.86,.3],[.6,.26]]){blob(x,y,w/2*k,h/2*k,0,.16,26);c.fillStyle=`rgba(150,104,80,${a})`;c.fill()}mud(x,y,w,h,3.4);for(const k of [1.02,.93,.8]){blob(x,y,w/2*k,h/2*k,0,.1,40);c.lineWidth=.4;c.strokeStyle='rgba(255,240,214,.35)';c.stroke()}}
 for(const {w,p} of P.channels||[]){const R=smooth(p,2);ribbon(R,w*1.5,2.6,0,'rgba(150,86,58,.3)');ribbon(R,w,2,0,'rgba(150,92,68,.62)');ribbon(R,w*.5,1.8,0,'rgba(222,178,140,.5)')
  for(let k=0;k<5;k++)worn(R,.3+r()*.4,k%2?'rgba(112,64,46,.3)':'rgba(255,238,208,.4)',(r()-.5)*w*.8,.55,9);for(const e of [-1,1])worn(R,.7,'rgba(92,46,36,.6)',e*w*.52,.7,4)
  for(let i=4;i<R.length;i+=11)if(r()<.55)mud(R[i][0],R[i][1],8+r()*7,5+r()*4,1.7);for(let i=0;i<R.length;i++)if(r()<.8){const o=(r()-.5)*w*1.3,j=min(R.length-2,i),a=atan2(R[j+1][1]-R[j][1],R[j+1][0]-R[j][0]);stone(R[i][0]-sin(a)*o,R[i][1]+cos(a)*o,.22+r()*r()*.9)}}
 // --- craters: lit rim, shaded near wall, rays thrown out
 for(const [x,y,R] of P.craters||[]){for(let i=0;i<13;i++){const a=r()*TAU,l=R*(1.25+r()*1.5);c.beginPath();c.moveTo(x+cos(a-.09)*R,y+sin(a-.09)*R);c.lineTo(x+cos(a)*l,y+sin(a)*l);c.lineTo(x+cos(a+.09)*R,y+sin(a+.09)*R);c.fillStyle=i%3?'rgba(140,80,56,.26)':'rgba(255,242,216,.42)';c.fill()}
  blob(x,y,R*.97,R*.97,0,.08,26);c.fillStyle='rgba(146,84,60,.5)';c.fill();soft('84,40,36',x-R*.32,y-R*.26,R*.85,R*.85,0,.72);soft('255,236,204',x+R*.42,y+R*.34,R*.5,R*.5,0,.4);blob(x,y,R*1.02,R*1.02,0,.09,26);c.lineWidth=.8;c.strokeStyle='rgba(255,242,216,.7)';c.stroke();for(let i=0;i<R*7;i++){const a=r()*TAU,d=R*(.9+r()*r()*1.2);stone(x+cos(a)*d,y+sin(a)*d,.2+r()*r()*.9)}}
 // --- the gouge a wreck ploughed
 if(P.furrow){const R=smooth(P.furrow,1.5);ribbon(R,17,3,0,'rgba(120,70,50,.2)');ribbon(R,9,2.4,0,'rgba(92,52,42,.42)');ribbon(R,4.6,1.8,0,'rgba(56,34,34,.4)');for(let i=0;i<R.length;i+=2){const a=r()*TAU,d=5+r()*9;if(r()<.6)stone(R[i][0]+cos(a)*d,R[i][1]+sin(a)*d,.3+r()*.9);if(r()<.2)soft('44,28,30',R[i][0]+(r()-.5)*6,R[i][1]+(r()-.5)*6,3+r()*4,2+r()*3,r()*3,.4)}for(let k=0;k<4;k++)worn(R,.4,'rgba(44,28,30,.4)',(r()-.5)*7,.55,6)}
 const roads=P.roads.map(R=>smooth(R,1.2)),RW=roads.map((_,i)=>P.roadW?.[i]||7.8),dirt=i=>P.trail||RW[i]<4.7
 const nearest=(x,y,no=-1)=>{let b=1e9,o=null;roads.forEach((R,i)=>{if(i!==no)for(let k=0;k<R.length;k+=3){const d=hypot(R[k][0]-x,R[k][1]-y);if(d<b){b=d;o=[R[k][0],R[k][1],i,k,d]}}});return o}
 // --- a way from one place to another that bends a little and keeps off the buildings
 const free=(R,skip)=>{for(const m of rocks){const l=(m[2]+.4)**2;for(let i=0;i<R.length;i++){const a=m[0]-R[i][0],b=m[1]-R[i][1];if(a*a+b*b<l){if(skip.some(k=>hypot(m[0]-k[0],m[1]-k[1])<k[2]))break;return false}}}return true}
 const trail=(a,b,skip,bend=.22)=>{for(let i=0;i<7;i++){const k=(r()-.5)*2*bend*(1+i*.35),dx=b[0]-a[0],dy=b[1]-a[1],R=smooth([a,[a[0]+dx*.35-dy*k,a[1]+dy*.35+dx*k],[a[0]+dx*.7-dy*k*.5,a[1]+dy*.7+dx*k*.5],b],1.5);if(free(R,skip))return R}return null}
 const tyres=(R,al,w=1)=>{for(const d of [-w,w]){worn(R,.52,`rgba(116,68,46,${al})`,d,.86,8);line(R,.16,`rgba(255,238,208,${al*.6})`,d+.34)}}
 // wheels from the landing line, fanning out towards the ways in
 for(let i=0;i<9;i++){const y=-58+i*14+r()*9,e=nearest(-70+r()*60,y*.8+(r()-.5)*30),R=trail([-166,y*1.2+(r()-.5)*40],[e[0],e[1]],[],.12);if(R)tyres(R,.2+r()*.14)}
 // --- under the buildings: ground trodden bare, one patch for each huddle, then what is left of any paving
 const B=P.build.map(([k,x,y,rot])=>{const a=rot*PI/180,f=KIND[k].foot;return {k,x,y,a,f,low:KIND[k].low,fuel:KIND[k].fuel,L:max(...f.map(([d,R])=>abs(d)+R)),w:max(...f.map(m=>m[1])),c:f.map(([d,R])=>[x+cos(a)*d,y+sin(a)*d,R])}})
 for(const [grow,rag,col] of [[5.2,.2,'rgba(142,92,66,.16)'],[2.7,.16,'rgba(126,82,62,.24)']]){c.beginPath();for(const b of B)if(!b.low)for(const [x,y,R] of b.c)blob(x,y,R+grow,R+grow,r()*6,rag,15,1);c.fillStyle=col;c.fill()}
 for(const b of B){if(!'plant refinery tanks depot hangar court hall block market dome spire tower bunker pump saucer drill array'.includes(b.k)||r()<.16)continue;const m=1.5+r()*3.5,ox=(r()-.5)*3,oy=(r()-.5)*3,e=.5+r()*.45;paving(b.x+ox,b.y+oy,(b.L+m)*2,(b.w+m)*2,b.a+(r()-.5)*.1,2.6+r()*1.7,(u,v)=>{const d=max(abs(u),abs(v));return d<.62?.96:e*(1.35-d*.75)})}
 // --- footpaths from door to door and down to the road
 const door=b=>[b.x+sin(b.a)*(b.w+.6),b.y-cos(b.a)*(b.w+.6)]
 const foot=B.filter(b=>'house shack market hall court dome block green spire relic statue bunker saucer tower'.includes(b.k));for(const b of foot){const d=door(b),n=nearest(...d);const to=[];if(n&&n[4]<34)to.push([n[0],n[1]]);const near=foot.filter(o=>o!==b).sort((p,q)=>hypot(p.x-b.x,p.y-b.y)-hypot(q.x-b.x,q.y-b.y));if(near[0])to.push(door(near[floor(r()*min(3,near.length))]));for(const t of to){const R=trail(d,t,[[b.x,b.y,b.L+1]],.3);if(R&&R.length<60){line(R,1.5,'rgba(255,236,204,.2)');worn(R,.85,'rgba(128,78,54,.36)',0,.85,6)}}}
 // --- wheel tracks from the yards, the drills and the parked trucks
 for(const b of B)if('rover drill depot stack hangar crane refinery plant pump tanks shuttle array turbine solar mast'.includes(b.k)){const n=nearest(b.x,b.y);if(!n||n[4]>60)continue;const a=atan2(n[1]-b.y,n[0]-b.x),R=trail([b.x+cos(a)*(b.w+.8),b.y+sin(a)*(b.w+.8)],[n[0],n[1]],[[b.x,b.y,b.L+1]],.35);if(R){tyres(R,.34);if(r()<.5)tyres(R.map(([x,y],i)=>[x+wob(i*.13)*1.6,y+wob(i*.13+50)*1.6]),.2)}}
 // --- the footing of the old dam
 if(P.sill){const R=smooth(P.sill,2);ribbon(R,13,1.6,0,'rgba(96,60,50,.5)');for(let i=0;i<R.length-3;i+=3){const [x,y]=R[i],a=atan2(R[i+3][1]-y,R[i+3][0]-x);if(r()<.85)paving(x,y,6.6,7+r()*2.5,a+(r()-.5)*.08,2.9,(u,v)=>1-abs(v)*.5,1)}for(const e of [-1,1])worn(R,.6,'rgba(72,48,46,.5)',e*4.6,.6,5)}
 // --- the runway: big slabs, some gone, tyre rubber down the middle, its number at the end
 if(P.runway){const [x0,y0,x1,y1,w]=P.runway,L=hypot(x1-x0,y1-y0),a=atan2(y1-y0,x1-x0),mx=(x0+x1)/2,my=(y0+y1)/2,R=[];for(let i=0;i<=L;i+=1.5)R.push([x0+cos(a)*i,y0+sin(a)*i]);ribbon(R,w+6,2,0,'rgba(140,92,68,.25)');paving(mx,my,L,w,a,4.4,(u,v)=>.93-.5*max(0,abs(v)-.5)-.45*max(0,u-.4),1)
  for(let i=0;i<6;i++)worn(R,.8,'rgba(48,36,40,.24)',(r()-.5)*3.6,.6,10);line(R,.5,'rgba(248,232,206,.6)',0,[5,4.4]);for(const e of [-1,1])worn(R,.35,'rgba(248,232,206,.7)',e*(w/2-.9),.62);c.save();c.translate(x0,y0);c.rotate(a);c.fillStyle='rgba(248,232,206,.7)';for(let i=0;i<7;i++)if(i!==3&&r()<.9)c.fillRect(2.5,-w/2+1.3+i*(w-2.6)/7,5+r()*1.5,.8);c.restore()
  for(let i=0;i<9;i++){const u=r()*L;crack(x0+cos(a)*u,y0+sin(a)*u,r()*6,7,1.5,.2,'rgba(60,40,40,.6)')}}
 // --- the round square, laid in rings
 if(P.plaza){const [x,y,R]=P.plaza;blob(x,y,R+3,R+3,0,.08,30);c.fillStyle='rgba(122,80,62,.34)';c.fill();for(let d=1.8,k=0;d<R+1.5;d+=1.9,k++){const n=floor(d*2.1)+3,o=r();for(let i=0;i<n;i++){if(r()<(d>R-1?.55:.1))continue;const a=(i+o)/n*TAU,b=(i+o+.93)/n*TAU,e=d+1.7+(r()-.5)*.3;c.beginPath();c.arc(x,y,d,a,b);c.arc(x,y,e,b,a,true);c.closePath();c.fillStyle=pick(k%3===1?['rgba(150,92,72,.9)','rgba(138,84,68,.9)']:['rgba(190,158,134,.9)','rgba(176,144,122,.9)','rgba(202,170,144,.88)']);c.fill()}}}
 // --- roads
 roads.forEach((R,i)=>{const w=RW[i];ribbon(R,w+5.5,1.9,0,'rgba(146,96,68,.24)',dirt(i)?9:4);if(!dirt(i))ribbon(R,w+1.3,1.1,.8,'rgba(104,70,60,.5)')})
 roads.forEach((R,i)=>{const w=RW[i]
  if(dirt(i)){ribbon(R,w,.9,0,'rgba(152,104,78,.5)',9);for(const d of [-1,1]){worn(R,.75,'rgba(106,64,48,.5)',d*.98,.88,8);worn(R,.3,'rgba(255,236,204,.42)',d*1.5,.6,6)}worn(R,.5,'rgba(236,200,162,.4)',0,.7,5);return}
  ribbon(R,w,.75,1.5,'rgba(134,110,102,.95)')})
 roads.forEach((R,i)=>{if(dirt(i))return;const w=RW[i],n=R.length,at=k=>{const p=R[min(n-1,k)],b=R[min(n-1,k+1)],a=R[max(0,min(n-1,k+1)-1)];return [p[0],p[1],atan2(b[1]-a[1],b[0]-a[0])]}
  // resurfaced lengths, darker or paler, that stop short
  for(let k=5;k<n-8;k+=12+floor(r()*26)){const L=R.slice(k,k+4+floor(r()*16));if(L.length>3)ribbon(L,w*(r()<.5?.92:.5),.35,0,r()<.55?'rgba(112,92,90,.42)':'rgba(164,138,122,.4)')}
  for(const d of [-.24,.24]){worn(R,w*.14,'rgba(88,68,68,.3)',d*w,.8,9);worn(R,.4,'rgba(66,50,54,.24)',d*w,.5,5)}
  // patches and cracks
  for(let k=0;k<n*.34;k++){const [x,y,a]=at(floor(r()*n)),o=(r()-.5)*w*.8;c.save();c.translate(x-sin(a)*o,y+cos(a)*o);c.rotate(a+(r()-.5)*.4);blob(0,0,.5+r()*1.7,.35+r()*.8,0,.3,7);c.fillStyle=pick(['rgba(86,68,68,.44)','rgba(172,146,128,.5)','rgba(100,80,76,.5)','rgba(206,160,122,.55)']);c.fill();c.restore()}
  for(let k=0;k<n*.16;k++){const [x,y,a]=at(floor(r()*n));crack(x-sin(a)*(r()-.5)*w*.7,y+cos(a)*(r()-.5)*w*.7,a+(r()<.6?PI/2:0),3+floor(r()*5),1,.17,'rgba(62,44,46,.6)')}
  // lumps broken from the edge
  for(let k=0;k<n*.5;k++){const [x,y,a]=at(floor(r()*n)),o=(r()<.5?-1:1)*(w/2+.2+r()*r()*2.4);blob(x-sin(a)*o,y+cos(a)*o,.25+r()*.6,.2+r()*.4,r()*3,.3,6);c.fillStyle=pick(['rgba(126,102,95,.9)','rgba(108,84,80,.8)']);c.fill()}
  for(const e of [-1,1])worn(R,.24,'rgba(248,230,200,.62)',e*(w/2-.75),.42,6)
  if(w>5.5)for(let k=2;k<n-3;k+=4)if(wob(k*.09+i*40)>-.35)line(R.slice(k,k+3),.27,`rgba(248,230,200,${.35+r()*.45})`)})
 // junctions: a wide worn apron, the lines gone, arcs where wheels cut the corner
 roads.forEach((R,i)=>{for(const k of [0,R.length-1]){const [x,y]=R[k],n=nearest(x,y,i);if(!n||n[4]>5||abs(x)>140||abs(y)>80)continue;const p=R[k?max(0,k-9):min(R.length-1,9)],a=atan2(p[1]-y,p[0]-x),w=RW[i],M=roads[n[2]],soil=dirt(i)
  for(const e of [-1,1]){const t=M[max(0,min(M.length-1,n[3]+e*10))],q=[x+cos(a)*11,y+sin(a)*11],C=smooth([[t[0],t[1]],[x+cos(a)*1.5,y+sin(a)*1.5],q],1);ribbon(C,soil?2.4:w*.62,.5,0,soil?'rgba(140,96,74,.5)':'rgba(130,106,99,.9)');for(const d of [-1,1])worn(C,.4,'rgba(66,50,54,.34)',d,.85)}
  blob(x,y,w*.8,w*.72,r()*3,.14,16);c.fillStyle='rgba(116,94,90,.5)';c.fill();for(let j=0;j<4;j++)crack(x+(r()-.5)*6,y+(r()-.5)*6,r()*6,5,1.1,.18,'rgba(62,44,46,.55)')}})
 // --- bays and hazard marks outside one of the hangar's doors, half worn off
 for(const b of B)if(b.k==='hangar'){const e=clearAt(b.x+cos(b.a)*(b.L+4.5),b.y+sin(b.a)*(b.L+4.5),1)?1:-1;c.save();c.translate(b.x,b.y);c.rotate(b.a);c.translate(e*(b.L+2.6),0);c.fillStyle='rgba(146,120,108,.8)';blob(0,0,4.4,5.8,0,.1,12);c.fill();c.strokeStyle='rgba(224,164,58,.8)';c.lineWidth=.42;c.setLineDash([3,.8,5,1.6]);c.strokeRect(-3,-4.6,6,9.2);c.setLineDash([]);c.lineWidth=.24;for(let i=-4;i<4.5;i+=1.5)if(r()<.7){c.beginPath();c.moveTo(-3,i);c.lineTo(3,i+1.4);c.stroke()}c.restore()}
 // --- landing pads, each at its own stage of ruin
 for(const [x,y,R] of P.pads){const age=.25+r()*.6,a0=r()*3;c.save();c.translate(x,y);c.rotate(a0);blob(0,0,R+2.6,R+2.6,0,.07,24);c.fillStyle='rgba(108,74,62,.4)';c.fill();const n=9+floor(r()*6);for(let i=0;i<n;i++)for(const [u,v] of [[0,.52],[.53,1]]){if(r()<age*.13)continue;const a=i/n*TAU,b=(i+.97)/n*TAU,o=v===1?R*(1-(r()<age*.5?r()*.16:0)):R*v;c.beginPath();c.arc(0,0,R*u,a,b);c.arc(0,0,o,b,a,true);c.closePath();c.fillStyle=pick(['rgba(140,120,115,.95)','rgba(130,110,106,.95)','rgba(150,128,120,.95)']);c.fill()}
  const ring=(d,w,col)=>{for(let a=0;a<TAU;a+=.5)if(r()>age*.5){c.beginPath();c.arc(0,0,d,a,a+.5);c.lineWidth=w;c.strokeStyle=col;c.stroke()}};c.lineCap='butt';ring(R*.93,.5,'rgba(246,230,206,.85)');ring(R*.62,.32,'rgba(224,164,58,.9)');ring(R*.3,.5,'rgba(232,90,60,.8)');c.lineCap='round';for(let i=0;i<4;i++){c.save();c.rotate(i*PI/2);c.fillStyle='rgba(246,230,206,.8)';if(r()>age*.3)c.fillRect(R*.68,-.35,R*.2,.7);c.restore()}
  for(let i=0;i<5;i++)crack((r()-.5)*R,(r()-.5)*R,r()*6,6,1.2,.17,'rgba(62,44,46,.6)');c.restore();soft('40,28,32',x+(r()-.5)*2,y+(r()-.5)*2,R*.75,R*.6,a0,.55);for(let i=0;i<14;i++)if(r()>age*.45){const a=i/14*TAU+a0;c.beginPath();c.arc(x+cos(a)*R*1.05,y+sin(a)*R*1.05,.4,0,7);c.fillStyle='rgba(255,214,110,1)';c.fill()}}
 // --- the beacon stands on a marked square
 {const x=BASES[1].x;paving(x,0,29,28,.04,3.3,(u,v)=>1.15-max(abs(u),abs(v))*.5,1);c.save();c.translate(x,0);c.strokeStyle='rgba(232,90,60,.75)';c.lineWidth=.6;c.setLineDash([9,1.2,4,2.2]);c.strokeRect(-13,-13,26,26);c.beginPath();c.arc(0,0,12,0,7);c.lineWidth=.35;c.stroke();c.setLineDash([]);c.restore()}
 // --- spills round the tanks and pipes, running off one way
 for(const b of B){const oily=b.fuel>6||'drill depot crane'.includes(b.k);if(!oily)continue;for(let i=0;i<3+floor(r()*3);i++){const a=r()*TAU,d=b.w+r()*3.5,x=b.x+cos(b.a)*(r()-.5)*b.L*1.5+cos(a)*d,y=b.y+sin(b.a)*(r()-.5)*b.L*1.5+sin(a)*d,R=.7+r()*2;blob(x,y,R,R*.7,a,.34,11);c.fillStyle=r()<.7?'rgba(44,30,34,.5)':'rgba(120,52,30,.4)';c.fill();const L=smooth([[x,y],[x+cos(a)*2.5+r(),y+sin(a)*2.5],[x+cos(a)*5+r()*2,y+sin(a)*4+r()*2]],1);worn(L,.5+r()*.5,'rgba(44,30,34,.34)',0,.9)}}
 // --- old burns
 for(let i=0;i<15;i++){const x=-110+r()*235,y=(r()-.5)*140,R=1.6+r()*r()*5;if(!clearAt(x,y,R*.6))continue;soft('38,26,30',x,y,R*1.3,R*(.8+r()*.4),r()*3,.5);for(let j=0;j<11;j++){const a=r()*TAU,l=R*(1+r()*1.1);c.beginPath();c.moveTo(x+cos(a)*R*.4,y+sin(a)*R*.4);c.lineTo(x+cos(a)*l,y+sin(a)*l);c.lineWidth=.2+r()*.5;c.strokeStyle='rgba(44,30,34,.26)';c.stroke()}}
 // --- footings of buildings that went long ago: a few rooms, walls broken off, one corner lost to the sand
 for(let i=0,k=0;i<60&&k<9;i++){const x=-88+r()*200,y=(r()-.5)*138,w=9+r()*9,h=6+r()*6;if(!clearAt(x,y,w*.55)||nearest(x,y)[4]<w*.6+4||hypot(x-112,y)<24)continue;k++;c.save();c.translate(x,y);c.rotate(r()*3);soft('150,100,76',0,0,w*.8,h*.9,0,.4);const m=(r()-.5)*w*.5,z=(r()-.5)*h*.4;for(const [a,b,d,e] of [[-w/2,-h/2,w/2,-h/2],[w/2,-h/2,w/2,h/2],[w/2,h/2,-w/2,h/2],[-w/2,h/2,-w/2,-h/2],[m,-h/2,m,h/2],[m,z,w/2,z]])for(let t=0;t<1;){const l=.12+r()*.3,u=min(1,t+l);if(r()<.74){for(const [o,lw,col] of [[.3,.8,'rgba(84,52,46,.4)'],[0,.62,'rgba(206,172,144,.95)']]){c.beginPath();c.moveTo(a+(d-a)*t+o,b+(e-b)*t+o);c.lineTo(a+(d-a)*u+o,b+(e-b)*u+o);c.lineWidth=lw;c.strokeStyle=col;c.lineCap='butt';c.stroke();c.lineCap='round'}}t=u+.03+r()*.08}for(let j=0;j<10;j++)stone((r()-.5)*w*1.3,(r()-.5)*h*1.3,.25+r()*.6);c.restore()}
 // --- cables: from the masts and the panels to whatever they feed, lying in loose curves, a clip here and there
 const wired=B.filter(b=>'mast array turbine solar plant pump tower bunker drill'.includes(b.k));for(const b of wired){const o=B.filter(m=>m!==b&&!m.low&&m.k!=='rover'&&hypot(m.x-b.x,m.y-b.y)>b.L+m.L&&hypot(m.x-b.x,m.y-b.y)<46).sort((m,n)=>hypot(m.x-b.x,m.y-b.y)-hypot(n.x-b.x,n.y-b.y))[0];if(!o)continue;const R=trail([b.x,b.y],[o.x,o.y],[[b.x,b.y,b.L+1],[o.x,o.y,o.L+1]],.3);if(!R)continue;line(R,.34,'rgba(96,54,42,.3)',.3);line(R,.2,'rgba(40,30,38,.8)');for(let i=3;i<R.length;i+=6){c.fillStyle='rgba(226,196,150,.9)';c.fillRect(R[i][0]-.3,R[i][1]-.3,.6,.6)}}
 // --- a surveyor's pegs: crosses and rings on a line that never became a road
 for(let k=0;k<3;k++){let x=-70+r()*140,y=(r()<.5?-1:1)*(18+r()*48),a=r()*TAU;const L=[];for(let i=0;i<4;i++){L.push([x,y]);a+=(r()-.5)*.6;x+=cos(a)*(9+r()*8);y+=sin(a)*(9+r()*8)}line(L,.13,'rgba(232,90,60,.5)',0,[1.2,1.2]);L.forEach(([x,y],i)=>{if(!clearAt(x,y,1))return;c.strokeStyle=i%2?'rgba(250,236,212,.85)':'rgba(232,90,60,.8)';c.lineWidth=.24;c.beginPath();c.moveTo(x-1.2,y);c.lineTo(x+1.2,y);c.moveTo(x,y-1.2);c.lineTo(x,y+1.2);if(i%2){c.moveTo(x+.8,y);c.arc(x,y,.8,0,7)}c.stroke()})}
 // --- fallen stone, thick at the foot of the rocks and along the edges of the field, almost none in the open
 for(const m of rocks)if(m[3]===0)for(let i=0;i<m[2]*7*look.stone;i++){const a=r()*TAU,d=m[2]+.6+r()*r()*8;stone(m[0]+cos(a)*d,m[1]+sin(a)*d,.2+r()*r()*1.1)}
 for(let i=0;i<460*look.stone;i++){const side=r()<.75,k=r()*r()*20,x=side?(r()-.5)*(F.W+30):(r()<.5?-1:1)*(F.W/2+10-k),y=side?(r()<.5?-1:1)*(F.H/2+9-k):(r()-.5)*F.H;if(wob(x*.06+(side?0:80))<-.15)continue;stone(x,y,.2+r()*r()*1.2)}
 // --- sand blown back: tongues across the roads from the windward side, drifts against walls, and a thin veil everywhere
 c.globalCompositeOperation='destination-out';const wind=look.dir;roads.forEach((R,i)=>{const w=RW[i];for(let k=2;k<R.length-2;k+=2){if(wob(k*.06+i*70)<.12||r()<.3)continue;const a=atan2(R[k+1][1]-R[k][1],R[k+1][0]-R[k][0]),g=sin(wind-a)>0?-1:1,l=3+r()*r()*10;{const e=w/2+.6-l*.3,b=r()<.6;c.fillStyle=`rgba(0,0,0,${.4+r()*.5})`;blob(R[k][0]-sin(a)*g*e+(r()-.5)*2,R[k][1]+cos(a)*g*e,l*.55,.4+r()*1.1,wind+(r()-.5)*.6,.34,12);if(b)c.fill()}for(let j=0;j<2;j++)soft('0,0,0',R[k][0]-sin(a)*g*(w/2+1.4-l*.32)+(r()-.5)*2,R[k][1]+cos(a)*g*(w/2+1.4-l*.32)+(r()-.5)*2,l*(.4+r()*.6),.7+r()*r()*2.6,wind+(r()-.5)*1.1,.35+r()*.6)}})
 for(let i=0;i<300;i++)soft('0,0,0',(r()-.5)*(F.W+30),(r()-.5)*(F.H+30),3+r()*9,.8+r()*2,wind+(r()-.5)*.5,.12+r()*.36)
 c.globalCompositeOperation='source-over'
 // streaks of pale sand trailing downwind of the buildings
 for(const b of B)if(!b.low)for(let i=0;i<3;i++){const d=b.w+1+r()*5;soft('255,236,204',b.x+cos(wind)*d+(r()-.5)*b.w,b.y+sin(wind)*d+(r()-.5)*b.w,3+r()*5,.6+r()*.9,wind,.35)}
 // the picture ends softly, so its edge never shows
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<26;i++)soft('0,0,0',-F.W/2-20+r()*5,(i/25-.5)*(F.H+50),26,9,0,.75)
 for(let i=0;i<100;i++){const t=r(),side=r()<.62;soft('0,0,0',side?(t-.5)*(F.W+44):(r()<.5?-1:1)*(F.W/2+20),side?(r()<.5?-1:1)*(F.H/2+20):(t-.5)*(F.H+44),13,6,side?0:PI/2,.9)}c.globalCompositeOperation='source-over'
 return canvas
}
