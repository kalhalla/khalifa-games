// Paints what lies flat on the sand into one picture laid over the field: roads, yards, landing pads, tyre tracks, markings.
import {F,BASES} from './sim.mjs'
import {KIND} from './places.mjs'
export const MARGIN=20
const PX=2048/(F.W+MARGIN*2)
export function paintGround(P,flip,canvas=document.createElement('canvas')){
 const W=canvas.width=2048,H=canvas.height=Math.round((F.H+MARGIN*2)*PX),c=canvas.getContext('2d'),s=flip?-1:1
 let q=7;const r=()=>((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296)
 c.clearRect(0,0,W,H);c.setTransform(PX,0,0,PX*s,(F.W/2+MARGIN)*PX,H/2);c.lineCap='round';c.lineJoin='round'
 const curve=(R,dy=0)=>{c.beginPath();c.moveTo(R[0][0],R[0][1]+dy);for(let i=1;i<R.length-1;i++){const [x,y]=R[i],[u,v]=R[i+1];c.quadraticCurveTo(x,y+dy,(x+u)/2,(y+v)/2+dy)}const e=R[R.length-1];c.lineTo(e[0],e[1]+dy)}
 const stroke=(R,w,col,dash=[],dy=0)=>{curve(R,dy);c.lineWidth=w;c.strokeStyle=col;c.setLineDash(dash);c.stroke();c.setLineDash([])}
 // old tyre tracks wandering off the roads
 for(let k=0;k<26;k++){let x=-130+r()*250,y=-70+r()*140,a=r()*6.28;const R=[[x,y]];for(let i=0;i<7;i++){a+=(r()-.5)*.7;x+=Math.cos(a)*13;y+=Math.sin(a)*13;R.push([x,y])}for(const d of [-.9,.9])stroke(R,.42,'rgba(122,72,48,.26)',[],d)}
 const slab=(x,y,w,h,ang=0,col='rgba(172,142,124,.88)')=>{c.save();c.translate(x,y);c.rotate(ang);c.fillStyle='rgba(112,78,64,.3)';c.fillRect(-w/2-.9,-h/2-.9,w+1.8,h+1.8);c.fillStyle=col;c.fillRect(-w/2,-h/2,w,h)
  for(let i=0;i<w*h/14;i++){c.fillStyle=r()<.5?'rgba(96,70,62,.13)':'rgba(236,210,184,.16)';c.fillRect(-w/2+r()*(w-3),-h/2+r()*(h-2),1+r()*4,.6+r()*2)}
  c.strokeStyle='rgba(92,66,60,.5)';c.lineWidth=.16;c.beginPath();for(let i=-w/2+4;i<w/2;i+=4){c.moveTo(i,-h/2);c.lineTo(i,h/2)}for(let j=-h/2+4;j<h/2;j+=4){c.moveTo(-w/2,j);c.lineTo(w/2,j)}c.stroke();c.strokeStyle='rgba(240,222,198,.75)';c.lineWidth=.3;c.strokeRect(-w/2+.5,-h/2+.5,w-1,h-1);c.restore()}
 // roads: shoulder, surface, ruts, edge lines, broken centre line
 for(const R of P.roads){stroke(R,11,'rgba(150,104,76,.28)');stroke(R,8.6,'rgba(112,80,70,.5)')}
 for(const R of P.roads)stroke(R,7.8,'rgba(134,110,102,.94)')
 for(const [x,y,w,h] of P.yards)slab(x,y,w,h)
 for(const R of P.roads){for(const d of [-1.9,1.9])stroke(R,1.1,'rgba(92,72,70,.3)',[],d);stroke(R,.26,'rgba(244,226,196,.8)',[2.6,2.6])}
 // aprons under the buildings, bays and hazard marks outside the big doors
 for(const [k,x,y,rot] of P.build){const ft=KIND[k].foot,ang=rot*Math.PI/180;if(KIND[k].low||k==='rover'||k==='shuttle')continue
  const L=Math.max(...ft.map(([d,q])=>Math.abs(d)+q))*2+3,w=Math.max(...ft.map(f=>f[1]))*2+3;slab(x,y,L,w,ang,'rgba(188,152,128,.62)')
  if(k==='hangar')for(const e of [-1,1]){c.save();c.translate(x,y);c.rotate(ang);c.translate(e*(L/2+3),0);c.fillStyle='rgba(150,124,112,.9)';c.fillRect(-3.4,-5,6.8,10);c.strokeStyle='rgba(224,164,58,.95)';c.lineWidth=.45;c.strokeRect(-3,-4.6,6,9.2);for(let i=-4;i<4.5;i+=1.5){c.beginPath();c.moveTo(-3,i);c.lineTo(3,i+1.4);c.lineWidth=.22;c.stroke()}c.restore()}}
 // landing pads: rings, cross marks, a ring of lamps
 for(const [x,y,R] of P.pads){c.save();c.translate(x,y);const ring=(q,w,col)=>{c.beginPath();c.arc(0,0,q,0,7);c.lineWidth=w;c.strokeStyle=col;c.stroke()};c.beginPath();c.arc(0,0,R+1.2,0,7);c.fillStyle='rgba(104,76,68,.45)';c.fill();c.beginPath();c.arc(0,0,R,0,7);c.fillStyle='rgba(138,118,114,.96)';c.fill()
  for(let i=0;i<12;i++){const a=i*Math.PI/6;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*R,Math.sin(a)*R);c.lineWidth=.14;c.strokeStyle='rgba(84,66,66,.5)';c.stroke()}ring(R*.95,.5,'rgba(246,230,206,.9)');ring(R*.62,.32,'rgba(224,164,58,.95)');ring(R*.3,.5,'rgba(232,90,60,.85)');for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);c.fillStyle='rgba(246,230,206,.9)';c.fillRect(R*.68,-.35,R*.2,.7);c.restore()}
  const g=c.createRadialGradient(0,0,0,0,0,R*.6);g.addColorStop(0,'rgba(50,36,38,.45)');g.addColorStop(1,'rgba(50,36,38,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R*.6,0,7);c.fill();for(let i=0;i<16;i++){const a=i*Math.PI/8;c.beginPath();c.arc(Math.cos(a)*R*1.04,Math.sin(a)*R*1.04,.42,0,7);c.fillStyle='rgba(255,214,110,1)';c.fill()}c.restore()}
 // the beacon stands on a marked square
 c.save();c.translate(BASES[1].x,0);c.strokeStyle='rgba(232,90,60,.8)';c.lineWidth=.6;c.strokeRect(-13,-13,26,26);c.beginPath();c.arc(0,0,12,0,7);c.lineWidth=.35;c.stroke();c.restore()
 // sand blown back over everything
 for(let i=0;i<620;i++){const x=-F.W/2-15+r()*(F.W+30),y=-F.H/2-15+r()*(F.H+30),w=2+r()*8;c.save();c.translate(x,y);c.rotate(-.25+r()*.5);c.globalCompositeOperation='destination-out';const g=c.createRadialGradient(0,0,0,0,0,w);g.addColorStop(0,'rgba(0,0,0,'+(.15+r()*.4)+')');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.scale(1,.32);c.beginPath();c.arc(0,0,w,0,7);c.fill();c.restore()}
 return canvas
}
