// The street: every building is its own object made of pieces, so it can be shot apart, seen through, or brought down.
import * as T from 'three'
import {Build,lin,clamp,lerp,rnd,pick,reseed,solid,cutPaint} from './kit.js'
const DK='#463a50',GL='#5fa9bf',LIT='#ffd993',CREAM='#fff0dc',RED='#e8503f',TEAL='#2ba39b',GOLD='#ffbf3a',STEEL='#8d96a6'
const FONT={A:'757',B:'',C:'',D:''}
const L5={H:['101','101','111','101','101'],O:['111','101','101','101','111'],T:['111','010','010','010','010'],E:['111','100','110','100','111'],L:['100','100','100','100','111'],G:['111','100','101','101','111'],A:['010','101','111','101','101'],S:['111','100','111','001','111'],B:['110','101','110','101','110'],R:['110','101','110','101','101'],D:['110','101','101','101','110'],I:['111','010','010','010','111'],N:['101','111','111','111','101'],K:['101','101','110','101','101'],C:['111','100','100','100','111'],P:['111','101','111','100','100'],M:['101','111','111','101','101'],V:['101','101','101','101','010']}
// block letters. dir 'x' reads along x and faces the camera end of the street, 'z' lies on the front
function word(b,str,x,y,z,s,color,{dir='x',flip=1,down=false}={}){[...str].forEach((ch,i)=>{const g=L5[ch];if(!g)return;for(let r=0;r<5;r++){let c=0;while(c<3){if(g[r][c]!=='1'){c++;continue}let e=c;while(e<3&&g[r][e]==='1')e++;const w=(e-c)*s,u=(c+(e-c)/2-1.5)*s+(down?0:(i-(str.length-1)/2)*4*s),v=y-(r+.5)*s-(down?i*6*s:0)
 dir==='x'?b.box(x+u*flip,v-s/2,z,w,s,.14,color,{small:1,glow:1.5,vary:0}):b.box(x,v-s/2,z-u,.14,s,w,color,{small:1,glow:1.5,vary:0});c=e}}})}
const lit=()=>rnd()<.22
// the two long faces and the two ends, floor by floor
function skin(b,dep,len,h,o){
 const {wall,wall2,glass=GL,fh=3.1,bay=2.6,y0=3.5,ribbon=.5,ends=true}=o,X=dep/2,Z=len/2,nf=Math.max(0,Math.round((h-y0)/fh)),H=(h-y0)/Math.max(1,nf),nb=Math.round(len/bay),B=len/nb,ne=Math.max(2,Math.round(dep/4)),EB=dep/ne
 for(let f=0;f<nf;f++){const y=y0+f*H,sp=H*(1-ribbon)
  for(let i=0;i<nb;i++){const z=-Z+(i+.5)*B,c=typeof wall2==='function'?wall2(f,i):(i%2&&wall2)||wall;b.box(X-.12,y,z,.32,sp,B-.04,c,{hp:70});const l=lit();b.box(X-.22,y+sp,z,.12,H-sp,B-.1,l?LIT:glass,{glass:1,glow:l?1.25:1,vary:.12})}
  if(ends)for(const s of [-1,1])for(let i=0;i<ne;i++){const x=-X+(i+.5)*EB,win=i%2===0&&(f+i)%2===0;b.box(x,y,s*(Z-.12),EB-.03,win?sp:H,.3,wall,{hp:80});if(win){const l=lit();b.box(x,y+sp,s*(Z-.2),EB-.2,H-sp,.12,l?LIT:glass,{glass:1,glow:l?1.25:1})}}}
}
function shop(b,dep,len,o){const X=dep/2,Z=len/2,n=Math.max(2,Math.round(len/3.4)),B=len/n
 for(let i=0;i<n;i++){const z=-Z+(i+.5)*B,door=i===(o.door??1);b.box(X-.2,door?0:.45,z,.12,door?2.7:2.25,B-.3,door?'#7fd0dc':pick([GL,LIT,'#8fd6cf']),{glass:1,glow:1.15});if(!door)b.box(X-.1,0,z,.3,.45,B-.05,o.base||TEAL,{hp:50});b.box(X-.05,0,z-B/2+.06,.34,2.7,.16,CREAM,{small:1})}
 b.box(X+.02,2.7,0,.5,.8,len-.02,o.band||RED,{hp:90})
 for(const s of [-1,1])b.box(0,0,s*(Z-.12),dep-.1,3.5,.3,o.end||o.base||CREAM,{hp:120})
 if(o.awning)for(let i=0;i<n;i++)b.box(X+.85,2.35,-Z+(i+.5)*B,1.7,.1,B-.12,i%2?CREAM:o.awning,{rz:-.22,small:1,hp:25})}
const core=(b,dep,len,h)=>b.box(0,.02,0,dep-.7,h-.1,len-.7,DK,{core:1,vary:0,hp:1e9})
const roof=(b,dep,len,h,c,c2)=>{b.box(0,h,0,dep+.3,.3,len+.3,c,{hp:200});for(const s of [-1,1]){b.box(s*dep/2,h+.3,0,.3,.55,len+.3,c2||c,{hp:60});b.box(0,h+.3,s*len/2,dep,.55,.3,c2||c,{hp:60})}}
const tank=(b,x,y,z,c)=>{for(const i of [-1,1])for(const j of [-1,1])b.box(x+i*.8,y,z+j*.8,.14,1.5,.14,STEEL,{small:1});b.cyl(x,y+1.5,z,1.3,1.3,1.7,c,{seg:12}).cyl(x,y+3.2,z,1.45,.1,.7,RED,{seg:12})}
const spike=(b,x,y,z,h,c)=>{b.cyl(x,y,z,.12,.04,h,CREAM,{seg:6,small:1});for(let i=0;i<3;i++)b.ball(x,y+h*(.45+i*.22),z,.34-.08*i,c,{seg:8,rings:6,small:1})}
const TYPES={
 // ribbon windows and tall coloured fins
 slab(b,o){const {dep,len,h,c}=o;core(b,dep,len,h);shop(b,dep,len,{band:c[2],base:c[1],awning:c[2],door:o.door});skin(b,dep,len,h,{wall:c[0],wall2:c[0]});for(let i=0;i<=4;i++)b.box(dep/2+.2,3.5,-len/2+i*len/4,.7,h-2.7,.2,c[1],{hp:90});roof(b,dep,len,h,CREAM,c[0]);tank(b,-1,h+.3,len*.2,c[1]);spike(b,2,h+.3,-len*.25,5,c[2])},
 // a grid of coloured panels
 grid(b,o){const {dep,len,h,c}=o;core(b,dep,len,h);shop(b,dep,len,{band:CREAM,base:c[1],awning:c[1],door:o.door});skin(b,dep,len,h,{wall:c[0],wall2:(f,i)=>[c[0],c[1],CREAM,c[2]][(f*3+i*2+(f&i))%4],bay:2.2,ribbon:.45});roof(b,dep,len,h,c[0],CREAM);b.box(-1,h+.3,0,3.4,2,4.5,CREAM).box(-1,h+2.3,0,4.2,.22,5.4,c[2])},
 // arches from pavement to roof
 arch(b,o){const {dep,len,h,c}=o;core(b,dep,len,h);const n=Math.round(len/3.3),B=len/n,X=dep/2;for(let i=0;i<n;i++){const z=-len/2+(i+.5)*B;for(let y=.1;y<h-2;y+=2.2){const l=lit();b.box(X-.28,y,z,.12,2.1,B-.35,l?LIT:GL,{glass:1,glow:l?1.25:1})}
   const w=B/2,p=[[-w,0],[-w+.28,0],[-w+.28,h-2.4]];for(let k=0;k<=6;k++){const a=Math.PI*(1-k/6);p.push([Math.cos(a)*(w-.28),h-2.4+Math.sin(a)*(w-.28)*1.15])}p.push([w-.28,0],[w,0],[w,h],[-w,h]);b.plate(p,.45,X,0,z,CREAM,{ry:Math.PI/2,hp:130})}
  for(const s of [-1,1]){const m=Math.round(dep/3);for(let i=0;i<m;i++)for(let y=0;y<h-.1;y+=h/3)b.box(-dep/2+(i+.5)*dep/m,y,s*(len/2-.12),dep/m-.05,h/3-.04,.3,i%2?c[0]:CREAM,{hp:90})}roof(b,dep,len,h,CREAM,c[0]);b.cyl(0,h+.3,0,2.6,2.6,.8,c[0],{seg:18}).cyl(0,h+1.1,0,3,.3,1.6,c[1],{seg:18})},
 // a diner with a roof that takes off
 diner(b,o){const {dep,len,h,c}=o,X=dep/2;core(b,dep,len,h-.8);const n=6,B=len/n;for(let i=0;i<n;i++){const z=-len/2+(i+.5)*B;b.box(X-.2,.6,z,.12,h-2,B-.16,i%2?LIT:GL,{glass:1,glow:1.2}).box(X-.1,0,z,.32,.6,B-.04,i%2?c[1]:CREAM,{hp:50})}
  for(const s of [-1,1])b.box(0,0,s*(len/2-.12),dep-.1,h-1,.3,c[0],{hp:120}).box(0,h*.45,s*(len/2),dep-.2,.4,.3,c[1])
  for(let i=0;i<4;i++)b.box(X-1.5-i*2.6,h-.9+i*-.12+.6,0,2.8,.34,len+1.6,i%2?CREAM:c[1],{rz:.2,hp:120})
  b.box(X+1.6,h+.05,0,2.6,.3,len+2,c[2],{rz:.36,hp:90});for(let i=0;i<9;i++)b.ball(X+2.7,h+.55,-len/2+i*len/8,.16,LIT,{seg:6,rings:5,small:1,glow:1.7})
  b.box(X-1.4,h,len/2-2.2,.5,6.2,.5,CREAM).star(X-1.4,h+7.2,len/2-2.2,1.7,GOLD,{glow:1.4}).star(X-1.4,h+7.2,len/2-2.0,.9,CREAM,{glow:1.4});b.box(X-1.4,h+2.1,len/2-1.95,4.5,1.7,.3,c[1]);word(b,'DINER',X-1.4,h+3.5,len/2-1.72,.21,LIT,{flip:o.flip})},
 hotel(b,o){const {dep,len,h,c}=o,X=dep/2;core(b,dep,len,h);shop(b,dep,len,{band:c[1],base:c[2],door:o.door??3});skin(b,dep,len,h,{wall:c[0],wall2:CREAM,bay:3.3,ribbon:.6});const nf=Math.round((h-3.5)/3.1),H=(h-3.5)/nf;for(let f=0;f<nf;f++)for(let i=0;i<6;i+=1)if((i+f)%2===0)b.box(X+.65,3.5+f*H+.1,-len/2+(i+.5)*len/6,1.3,.16,len/6-.4,CREAM,{small:1}).box(X+1.25,3.5+f*H+.26,-len/2+(i+.5)*len/6,.1,.7,len/6-.4,c[1],{small:1,hp:25})
  roof(b,dep,len,h,CREAM,c[1]);b.box(X+1.3,4.2,len/2-.6,1.7,h-2.5,.4,c[1],{hp:120});word(b,'HOTEL',X+1.3,h+1,len/2-.35,.36,LIT,{flip:o.flip,down:true});b.box(X+1.6,2.9,(o.dz||0),3.2,.25,5,c[2],{hp:80}).box(X+3.1,3.1,(o.dz||0),.15,.5,5,GOLD,{glow:1.3,small:1});tank(b,-1.5,h+.3,-len*.2,c[2])},
 // the one that comes down: a tall slab with a saucer on top
 tower(b,o){const {dep,len,h,c}=o;core(b,dep,len,h);shop(b,dep,len,{band:c[2],base:CREAM});skin(b,dep,len,h,{wall:c[0],wall2:c[1],bay:2.9,ribbon:.5});for(const z of [-len/2,len/2])b.box(dep/2+.15,3.5,z,.6,h-2.5,.5,CREAM,{hp:120});roof(b,dep,len,h,CREAM,c[2]);b.cyl(0,h+.3,0,1.2,.8,2,CREAM,{seg:12}).cyl(0,h+2.3,0,1.4,5,1.2,c[2],{seg:22}).cyl(0,h+3.5,0,5,3.4,.9,CREAM,{seg:22}).cyl(0,h+4.4,0,3.2,.6,1.1,GL,{seg:18});for(let i=0;i<14;i++){const a=i/14*6.283;b.ball(Math.cos(a)*4.9,h+3.5,Math.sin(a)*4.9,.24,LIT,{seg:6,rings:5,small:1,glow:1.7})}spike(b,0,h+5.4,0,5,RED)},
 station(b,o){const {dep,len}=o,X=dep/2;// a glass office at the back, a winged canopy on two slanted legs
  b.box(-X+2.6,.02,0,4.6,3,len*.5,DK,{core:1,vary:0});for(let i=0;i<4;i++)b.box(-X+5.05,.5,-len*.25+(i+.5)*len*.125,.14,2.5,len*.12,i%2?LIT:GL,{glass:1,glow:1.2});b.box(-X+2.7,3.05,0,5.8,.35,len*.56,RED).box(-X+2.7,0,len*.255,4.8,3.05,.25,CREAM,{hp:90}).box(-X+2.7,0,-len*.255,4.8,3.05,.25,CREAM,{hp:90})
  for(const z of [-4,4])b.box(1,0,z,.5,4.3,.5,CREAM,{rz:.18,hp:200}).box(1.2,0,z,.5,4.3,.5,CREAM,{rz:-.18,hp:200})
  for(let i=0;i<4;i++)b.box(3.6-i*2.3,4.35+Math.abs(i-1.3)*.42,0,2.5,.36,14-Math.abs(i-1.3)*1.2,i%2?CREAM:RED,{rz:(i-1.3)*-.17*-1,hp:150})
  for(let i=0;i<8;i++)b.ball(4.7,4.9,-6+i*1.7,.17,LIT,{seg:6,rings:5,small:1,glow:1.7})
  b.box(X-1.4,0,len/2-2.4,.35,7.5,.35,CREAM,{small:1}).add(new T.CylinderGeometry(1.75,1.75,.35,22),X-1.4,8.6,len/2-2.4,RED,{rx:Math.PI/2}).add(new T.CylinderGeometry(1.45,1.45,.42,22),X-1.4,8.6,len/2-2.4,CREAM,{rx:Math.PI/2,glow:1.2});word(b,'GAS',X-1.4,9.1,len/2-2.12,.21,RED,{flip:o.flip})},
 plain(b,o){const {dep,len,h,c}=o;core(b,dep,len,h);b.box(0,0,0,dep,h,len,c[0],{hp:1e9});roof(b,dep,len,h,c[1])}
}
const PAL=[['#f7a99b','#53b3a8','#ffc65c'],['#8fd6c2','#f58f7c','#ffe08c'],['#ffd08f','#6fa8dc','#e8604c'],['#bba6e6','#ff9d86','#ffd166'],['#93c6ec','#f7a2b4','#ffd166'],['#f5b3c8','#5fb7c4','#ff9f5a'],['#ffe1a6','#e8604c','#53b3a8']]
export function carGeo(color,roofc=CREAM,big=false){
 const b=new Build,o={vary:0},Lh=big?2.9:2.55
 b.box(0,.38,0,1.95,.42,Lh*2,color,o).box(0,.78,.1,1.85,.16,Lh*2-.3,color,o)
 b.box(0,.92,-.15,1.62,.5,2.3,'#39495c',{vary:0,glass:1}).box(0,1.40,-.2,1.68,.12,2.0,roofc,o)
 b.box(0,.88,Lh-1,1.5,.10,1.7,color,o)
 for(const s of [-1,1]){b.plate([[-1.4,0],[1.1,0],[1.35,.62],[.9,.42],[-1.4,.06]],.13,s*.9,.86,-Lh+1.15,color,{ry:Math.PI/2,vary:0});b.add(new T.ConeGeometry(.15,.5,8),s*.72,.72,-Lh-.1,'#ff2a1f',{rx:-Math.PI/2,glow:2.2,vary:0});b.ball(s*.66,.68,Lh,.17,'#fff3c4',{seg:8,rings:6,glow:1.8,vary:0});b.box(s*.99,.62,0,.04,.09,Lh*1.7,'#e8eef2',o)
  for(const z of [-1,1]){b.add(new T.CylinderGeometry(.37,.37,.26,12),s*.86,.37,z*(Lh-1),'#1d1b24',{rz:Math.PI/2,vary:0}).add(new T.CylinderGeometry(.24,.24,.28,12),s*.87,.37,z*(Lh-1),'#f5efe6',{rz:Math.PI/2,vary:0}).add(new T.CylinderGeometry(.13,.13,.3,8),s*.87,.37,z*(Lh-1),'#aeb9c4',{rz:Math.PI/2,vary:0})}}
 b.box(0,.42,Lh+.08,2,.2,.2,'#dfe7ec',o).box(0,.42,-Lh-.08,2,.2,.2,'#dfe7ec',o)
 return b.geo()}
function propGeo(k){const b=new Build,o={vary:0}
 if(k==='lamp'){b.cyl(0,0,0,.14,.07,5.4,CREAM,{seg:7,vary:0});for(const s of [-1,1])b.box(s*.6,5.3,0,1.3,.08,.08,CREAM,{rz:s*.3,vary:0}).ball(s*1.2,5.35,0,.32,LIT,{seg:9,rings:7,glow:1.6,vary:0})}
 if(k==='tree'){b.cyl(0,0,0,.45,.5,.45,CREAM,{seg:10,vary:0}).cyl(0,.4,0,.12,.09,1.8,'#7b5646',{seg:6,vary:0}).ball(0,3,0,1.15,'#6fbf9c',{seg:9,rings:7,vary:0}).ball(.1,4.1,0,.75,'#8ad3a8',{seg:8,rings:6,vary:0})}
 if(k==='planter'){b.box(0,0,0,2.6,.75,.95,'#f3e2d3',o).box(0,.75,0,2.4,.12,.75,'#6b4c43',o);for(let i=0;i<5;i++)b.ball(-1+i*.5,1.0,(i%2)*.16-.08,.36,i%2?'#ff8f9e':'#74c29b',{seg:7,rings:5,vary:0})}
 if(k==='kiosk'){b.cyl(0,0,0,.95,.95,2.3,'#ffcf6b',{seg:14,vary:0}).cyl(0,.5,0,.98,.98,1.2,RED,{seg:14,vary:0}).cyl(0,2.3,0,1.35,1.1,.2,CREAM,{seg:14,vary:0}).ball(0,2.75,0,.3,GOLD,{seg:8,rings:6,glow:1.3,vary:0})}
 if(k==='bench'){b.box(0,.42,0,1.9,.1,.55,'#f58f7c',o).box(0,.52,-.25,1.9,.5,.08,'#f58f7c',o);for(const s of [-1,1])b.box(s*.75,0,0,.1,.42,.5,STEEL,o)}
 if(k==='table'){b.cyl(0,0,0,.32,.06,.7,CREAM,{seg:8,vary:0}).cyl(0,.7,0,.62,.62,.07,'#fff7ea',{seg:14,vary:0}).cyl(0,.77,0,.12,.09,.16,RED,{seg:7,vary:0});for(const s of [-1,1])b.box(s*.95,.42,0,.42,.07,.42,TEAL,o).box(s*1.14,.45,0,.06,.5,.42,TEAL,o).box(s*.95,0,0,.08,.42,.08,STEEL,o)}
 if(k==='meter')b.cyl(0,0,0,.05,.05,1.1,STEEL,{seg:6,vary:0}).ball(0,1.25,0,.2,TEAL,{seg:8,rings:6,vary:0})
 if(k==='pump')b.box(0,0,0,.95,.2,.8,CREAM,o).box(0,.2,0,.75,1.5,.6,RED,o).box(0,1.0,0,.8,.5,.64,CREAM,{vary:0,glow:1.1}).ball(0,2.05,0,.36,'#fff3cf',{seg:9,rings:7,glow:1.5,vary:0})
 return b.geo()}
const PROP={lamp:{hp:30,r:.2},tree:{hp:35,r:.45},planter:{hp:170,cover:[1.3,.48,1]},kiosk:{hp:260,cover:[.98,.98,2.4]},table:{hp:18,r:.5},bench:{hp:25,r:.5},meter:{hp:10,r:.15},pump:{hp:40,cover:[.5,.42,1.7]}}
export class City{
 constructor(scene){this.scene=scene;this.g=new T.Group();scene.add(this.g);this.B=[];this.props=[];this.cars=[];this.im={};this.M=new T.Matrix4();this.Q=new T.Quaternion();this.make()}
 make(){
  reseed(1965);this.ground()
  const L=(z,len,h,type,p,o={})=>this.building(-1,z,len,h,type,p,o),R=(z,len,h,type,p,o={})=>this.building(1,z,len,h,type,p,o)
  L(46,24,15,'slab',4,{lite:1});L(21.5,24,12,'grid',0);L(-3,23,10,'slab',1);L(-23,15.5,5.2,'diner',0);L(-47,24,13,'arch',3);L(-70,20,10,'grid',2)
  R(46,24,13,'grid',3,{lite:1});R(21.5,24,16,'slab',5);R(-3,23,9.5,'arch',4);R(-23,15.5,12.5,'slab',2);R(-47,24,9.6,'grid',5);R(-70,20,9,'slab',6)
  L(-106,23,12.5,'slab',4);this.station=L(-130,23,5,'station',0,{dep:17,hp:2});this.tower=L(-153,20,29,'tower',5,{dep:12,hp:4});L(-177,24,12,'arch',1)
  R(-106,23,10,'grid',1);this.hotel=R(-130,23,16,'hotel',0,{hp:5});R(-153,20,10,'slab',3);R(-177,24,14,'grid',4)
  // behind the side street, and the ends
  for(const s of [-1,1]){this.back(s*50,-88,14,26,16,PAL[s>0?0:4]);this.back(s*34,-70,16,20,14,PAL[2]);this.back(s*34,-106,16,23,18,PAL[3])}
  this.back(0,-200,60,14,20,PAL[5]);
  // far skyline for the opening shot, with the sun behind it
  for(let i=0;i<16;i++){const x=-70+i*9.5+rnd(-2,2);if(Math.abs(x)<8)continue;this.back(x,96+rnd(0,40),7,7,rnd(16,46),PAL[i%7],true)}
  const b=new Build;b.cyl(0,0,0,3.2,.9,38,CREAM,{seg:12}).cyl(0,36,0,1.5,8.5,2.2,RED,{seg:26}).cyl(0,38.2,0,8.5,5.5,1.7,CREAM,{seg:26}).cyl(0,39.9,0,5,1,2.2,GL,{seg:20}).cyl(0,42,0,.4,.05,14,CREAM,{seg:6});for(let i=0;i<20;i++){const a=i/20*6.283;b.ball(Math.cos(a)*8.3,38.2,Math.sin(a)*8.3,.4,LIT,{seg:6,rings:5,glow:1.7})}
  b.box(0,17,-30,150,1.4,1.6,CREAM);for(let i=0;i<6;i++)b.box(-62+i*25,0,-30,1.2,17,1.2,CREAM);for(let i=0;i<4;i++)b.box(4+i*7.2,18.6,-30,6.8,2.6,2.6,i%3?'#8fd6c2':RED).box(4+i*7.2,19.6,-30,5.8,.9,2.7,LIT,{glow:1.4})
  const m=new T.Mesh(b.geo(),solid);m.position.set(5,0,118);this.g.add(m)
  this.gantry()
  // street furniture
  const P=(k,x,z,ry=0)=>this.prop(k,x,z,ry)
  for(const z of [26,10,-7,-45,-62,-78,-99,-116,-146,-163])for(const s of [-1,1])P('lamp',s*5.35,z+s*2.5,0)
  for(const z of [18,2,-12,-41,-55,-73,-111,-158,-170])for(const s of [-1,1])P('tree',s*6.9,z-s*1.6)
  for(const [x,z] of [[-6.4,5],[6.5,-9],[-6.6,-58],[6.5,-64],[6.4,-143],[-6.4,-166]])P('bench',x,z,x<0?Math.PI/2:-Math.PI/2)
  for(const z of [-3,-8,-13,-50,-55,-68,-103,-108,-156,-161])P('meter',5.1,z)
  P('kiosk',4.0,-47.5)
  // cover for the ambush, and on the way to the hotel
  for(const [k,x,z,r] of [['planter',-3.6,-84.5,0],['planter',3.4,-83,0],['kiosk',0,-86.5,0],['planter',-1.2,-81.5,0],['planter',5.6,-97.5,0],['planter',-5.7,-98.5,0],['planter',-5.9,-105,0],['kiosk',5.9,-104.5,0],['planter',2.2,-101.5,.2],['planter',-1.9,-108,-.15],['planter',5.7,-112,0],['planter',-2.4,-117,0],['planter',2.8,-119.5,0],['planter',4.8,-125.5,0]])P(k,x,z,r)
  for(const [x,z] of [[-6.2,-101.6],[-6.9,-103.5],[-7.0,-99.9]])P('table',x,z)
  this.pumps=[[-13.2,-126.5],[-13.2,-133.5],[-16.4,-126.5],[-16.4,-133.5]].map(([x,z])=>P('pump',x,z))
  for(const k in PROP){const list=this.props.filter(p=>p.k===k),m=new T.InstancedMesh(propGeo(k),solid,Math.max(1,list.length));m.castShadow=m.receiveShadow=true;list.forEach((p,i)=>{p.i=i;p.m=m;this.place(p)});m.computeBoundingSphere();m.frustumCulled=false;this.g.add(m);this.im[k]=m}
  const C=(x,z,ry,c,r)=>this.car(x,z,ry,c,r)
  C(-4.1,3,0,'#8fd6c2');C(4.1,-6,Math.PI,'#f7a2b4');C(-4.1,-57,0,'#ffd166');C(4.1,-69,Math.PI,'#93c6ec');C(4.2,-93.5,Math.PI/2+.1,'#ff9d86');C(-4.2,-112,0,'#bba6e6');C(4.1,-108,Math.PI,'#8fd6c2');C(4.1,-150,Math.PI,'#ffd166');C(-4.1,-160,0,'#f7a2b4')
  this.getaway=C(-10.2,-130,-.12,'#ff7f9b','#fff0dc',true);this.getaway.boss=true;this.getaway.hp=70
  this.finish();this.grid()
 }
 back(x,z,w,d,h,p,far){(this.bk||=[]).push(1);if(!this.bb)this.bb=new Build;const b=this.bb;b.box(x,0,z,w,h,d,p[0]).box(x,h,z,w+.5,.4,d+.5,CREAM);const n=Math.floor(h/3.2);for(let f=1;f<n;f++){for(const s of far?[-1]:[-1,1])b.box(x,f*3.2,z+s*d/2,w-1,1.3,.12,lit()?LIT:GL,{glow:1.1});if(!far)for(const s of [-1,1])b.box(x+s*w/2,f*3.2,z,.12,1.3,d-1,GL)}
  if(!far)(this.solidB||=[]).push({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h})
  if(!this.bm){this.bm=new T.Mesh(new T.BufferGeometry(),solid);this.bm.castShadow=this.bm.receiveShadow=true;this.g.add(this.bm)}}
 ground(){
  const b=new Build,o={vary:0},f=(x,z,w,d,c,y=0)=>b.add(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),x,y,z,c,o)
  f(0,-40,400,420,'#d8c2c2',-.03);f(0,-70,9.6,290,'#c9b3b8',0);f(0,-88,120,9.6,'#c9b3b8',.004)
  for(const s of [-1,1]){f(s*6.7,6.5,3.8,177,'#f0dccf',.012);f(s*6.7,-151,3.8,114,'#f0dccf',.012);f(s*4.85,6.5,.22,177,'#fff3e6',.02);f(s*4.85,-151,.22,114,'#fff3e6',.02);f(s*34,-81.4,51,3.4,'#f0dccf',.014);f(s*34,-94.6,51,3.4,'#f0dccf',.014)
   for(let z=60;z>-198;z-=3.4)if(z<-95||z>-80)f(s*6.7,z,3.8,.06,'#d3b8b0',.02)
   for(let z=58;z>-198;z-=13.6)if(z<-98||z>-78){b.add(new T.CircleGeometry(.75,18).rotateX(-Math.PI/2),s*7.2,.022,z-1.7,(z/13.6|0)%2?'#f7b7a6':'#9ad6ca',o)}}
  for(let z=60;z>-198;z-=6)if((z>-16||z<-40)&&(z<-97||z>-79))f(0,z,.24,2.6,'#fff0dc',.01)
  for(const z of [-80.6,-95.4])for(let i=0;i<7;i++)f(-3.9+i*1.3,z,.7,2.6,'#fff0dc',.012)
  for(const x of [-7,7])for(let i=0;i<7;i++)f(x,-88-3.9+i*1.3,2.6,.7,'#fff0dc',.012)
  // the lane in front of the shutter
  f(0,-26.3,9.4,12.4,'#ae97a6',.012);for(let i=0;i<8;i++)b.add(new T.PlaneGeometry(.5,3.2).rotateX(-Math.PI/2),-4.1+i*1.17,.02,-31.3,GOLD,{vary:0,ry:-.6})
  f(-16.5,-130,16.2,22,'#e9c9c0',.016);for(const z of [-126.5,-133.5])f(-14.8,z,6,1.7,'#fff0dc',.024)
  const m=new T.Mesh(b.geo(),solid);m.receiveShadow=true;this.g.add(m)
 }
 building(side,z,len,h,type,p,o){
  const dep=o.dep||12,b=new Build,x=side*(8.6+dep/2);(TYPES[type])(b,{dep,len,h,c:PAL[p],flip:-side,...o})
  const geo=b.geo(),m=new T.Mesh(geo,cutPaint());m.position.set(x,0,z);m.rotation.y=side>0?Math.PI:0;m.castShadow=m.receiveShadow=true;this.g.add(m);m.updateMatrixWorld()
  const q={type,side,x,z,dep,len,h,mesh:m,geo,bits:geo.userData.bits,s:side>0?-1:1,hp:o.hp||Math.max(3,Math.round(h/3.2)),cut:0,colors:PAL[p],x0:x-dep/2,x1:x+dep/2,z0:z-len/2,z1:z+len/2,big:1,top:geo.boundingBox.max.y}
  if(type==='station'){q.x1=x-dep/2+5.2;q.z0=z-len*.26;q.z1=z+len*.26;q.open=1}
  this.B.push(q);return q}
 gantry(){
  const b=new Build;for(const s of [-1,1])b.box(s*8.1,0,-33,1.3,6.6,2,CREAM).box(s*8.1,6.6,-33,1.6,.4,2.4,RED).ball(s*8.1,7.5,-33,.55,GOLD,{glow:1.5});b.box(0,4.9,-33,15,1.3,1.5,RED).box(0,6.2,-33,15.4,.25,1.9,CREAM);word(b,'STOP',0,6.05,-32.2,.21,LIT);for(let i=0;i<9;i++)b.ball(-6.8+i*1.7,6.6,-33,.17,LIT,{seg:6,rings:5,glow:1.6})
  const m=new T.Mesh(b.geo(),solid);m.castShadow=m.receiveShadow=true;this.g.add(m)
  const s=new Build;for(let i=0;i<10;i++)s.box(0,-5+i*.5,0,15,.44,.22,i%2?'#aab4c4':'#c4cddb',{vary:0});for(let i=0;i<9;i++)s.box(-6.6+i*1.65,-4.9,.14,.8,.5,.06,i%2?'#1f1c26':GOLD,{vary:0,glow:1.1})
  this.shut=new T.Mesh(s.geo(),solid);this.shut.castShadow=this.shut.receiveShadow=true;this.shut.position.set(0,5,-33);this.shut.userData={open:1};this.g.add(this.shut);this.setShutter(1)}
 setShutter(o){this.open=o;this.shut.scale.y=Math.max(.03,1-o)}
 prop(k,x,z,ry=0){const d=PROP[k],p={k,x,z,ry,hp:d.hp,max:d.hp,alive:true,r:d.r||0};if(d.cover){const [a,b,h]=d.cover,c=Math.abs(Math.cos(ry)),s=Math.abs(Math.sin(ry));p.hw=a*c+b*s;p.hd=a*s+b*c;p.h=h;p.cover=k!=='pump'}this.props.push(p);return p}
 place(p){this.M.compose(new T.Vector3(p.x,0,p.z),this.Q.setFromAxisAngle(new T.Vector3(0,1,0),p.ry),new T.Vector3().setScalar(p.alive?1:0));p.m.setMatrixAt(p.i,this.M);p.m.instanceMatrix.needsUpdate=true}
 car(x,z,ry,c,r,big){const m=new T.Mesh(carGeo(c,r,big),solid);m.castShadow=m.receiveShadow=true;m.rotation.order='YXZ';const q={x,z,y:0,ry,mesh:m,color:c,hp:90,alive:true,burn:-1,vy:0,spin:0,pitch:0,roll:0,h:1.15,cover:true,car:true};this.g.add(m);this.box(q);this.cars.push(q);this.setCar(q);return q}
 box(q){const c=Math.abs(Math.cos(q.ry)),s=Math.abs(Math.sin(q.ry));q.hw=1*c+2.6*s;q.hd=1*s+2.6*c}
 setCar(q){q.mesh.position.set(q.x,q.y,q.z);q.mesh.rotation.set(q.pitch,q.ry,q.roll)}
 char(q){const c=q.mesh.geometry.attributes.color;for(let i=0;i<c.count*3;i++)c.array[i]=Math.min(.09,c.array[i]*.10+.012);c.needsUpdate=true}
 // things that stop a bullet or a man, as flat boxes
 solids(low){const o=[];for(const b of this.B)if(!b.down)o.push(b);for(const c of this.cars)if(c.y<.5)o.push(c);for(const p of this.props)if(p.alive&&p.hw)o.push(p);return o}
 // nearest thing along a ray in the plan. y: how high the bullet flies. skip: how near the shooter low things are ignored
 ray(x,z,dx,dz,max,y,skip=0,ignore){let best=null,t0=max;
  const test=(o,x0,x1,z0,z1)=>{let a=0,b=t0;if(Math.abs(dx)<1e-6){if(x<x0||x>x1)return}else{let p=(x0-x)/dx,q=(x1-x)/dx;if(p>q)[p,q]=[q,p];a=Math.max(a,p);b=Math.min(b,q)}if(Math.abs(dz)<1e-6){if(z<z0||z>z1)return}else{let p=(z0-z)/dz,q=(z1-z)/dz;if(p>q)[p,q]=[q,p];a=Math.max(a,p);b=Math.min(b,q)}if(a<=b&&a<t0){if(o.h<2&&a<skip)return;t0=a;best=o}}
  for(const b of this.B)if(!b.down&&b.h>y)test(b,b.x0,b.x1,b.z0,b.z1);for(const b of this.solidB||[])test(b,b.x0,b.x1,b.z0,b.z1)
  for(const c of this.cars)if(c!==ignore&&c.y<.5&&c.h>y)test(c,c.x-c.hw,c.x+c.hw,c.z-c.hd,c.z+c.hd);for(const p of this.props)if(p.alive&&p.hw&&p.h>y&&p!==ignore)test(p,p.x-p.hw,p.x+p.hw,p.z-p.hd,p.z+p.hd)
  if(this.open<.5&&(z+33)*(z+dz*max+33)<0){const a=(-33-z)/dz;if(a<t0){t0=a;best={shutter:1,h:5}}}
  return {t:t0,o:best}}
 clear(a,b,y=1.35){const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return this.ray(a.x,a.z,dx/l,dz/l,l-.2,y,1.6).o===null}
 // --- finding the way: a grid of half-blocked cells and a straightened path
 grid(){const G=.75;this.G=G;this.gx=Math.ceil(68/G);this.gz=Math.ceil(236/G);const g=this.cells=new Uint8Array(this.gx*this.gz),r=.42,mark=(x0,x1,z0,z1)=>{for(let j=Math.max(0,Math.ceil((40-z1-r)/G-.5));j<this.gz&&40-(j+.5)*G>z0-r;j++)for(let i=Math.max(0,Math.ceil((x0-r+34)/G-.5));i<this.gx&&(i+.5)*G-34<x1+r;i++)g[j*this.gx+i]=1}
  for(const b of this.B)if(!b.down)mark(b.x0,b.x1,b.z0,b.z1);else if(b.rub)mark(b.rub[0],b.rub[1],b.rub[2],b.rub[3]);for(const c of this.cars)if(c!==this.moving)mark(c.x-c.hw,c.x+c.hw,c.z-c.hd,c.z+c.hd);for(const p of this.props)if(p.alive&&p.hw)mark(p.x-p.hw,p.x+p.hw,p.z-p.hd,p.z+p.hd);for(const b of this.solidB||[])mark(b.x0,b.x1,b.z0,b.z1);mark(-8.7,-7.4,-34,-32);mark(7.4,8.7,-34,-32);this.stale=false}
 blocked(x,z){const i=Math.floor((x+34)/this.G),j=Math.floor((40-z)/this.G);return i<0||j<0||i>=this.gx||j>=this.gz||this.cells[j*this.gx+i]===1}
 free(x,z){if(!this.blocked(x,z))return {x,z};for(let r=1;r<14;r++){let b=null,bd=1e9;for(let k=0;k<20;k++){const a=k/20*6.283,X=x+Math.cos(a)*r*.6,Z=z+Math.sin(a)*r*.6;if(!this.blocked(X,Z)){const d=Math.abs(X)*.05;if(d<bd){bd=d;b={x:X,z:Z}}}}if(b)return b}return {x,z}}
 walkable(a,b){const d=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.3);for(let i=1;i<=n;i++)if(this.blocked(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;return true}
 path(a,b){if(this.stale)this.grid();b=this.free(b.x,b.z);if(this.walkable(a,b))return [b];const {G,gx,gz,cells}=this,id=(x,z)=>clamp(Math.floor((40-z)/G),0,gz-1)*gx+clamp(Math.floor((x+34)/G),0,gx-1),A=this.free(a.x,a.z),s=id(A.x,A.z),e=id(b.x,b.z),n=gx*gz
  if(!this.gs||this.gs.length!==n){this.gs=new Float32Array(n);this.pr=new Int32Array(n)}const gs=this.gs.fill(1e9),pr=this.pr,ex=e%gx,ez=e/gx|0,H=[],hc=i=>{const x=Math.abs(i%gx-ex),z=Math.abs((i/gx|0)-ez);return Math.max(x,z)+.41*Math.min(x,z)}
  const push=(f,i)=>{let k=H.length;H.push([f,i]);while(k){const p=k-1>>1;if(H[p][0]<=f)break;H[k]=H[p];k=p}H[k]=[f,i]},pop=()=>{const r=H[0],l=H.pop();if(H.length){let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[k]=H[c];k=c}H[k]=l}return r}
  gs[s]=0;pr[s]=-1;push(hc(s),s);let it=0,ok=false;while(H.length&&it++<9000){const [,i]=pop();if(i===e){ok=true;break}const x=i%gx,z=i/gx|0;for(let k=0;k<8;k++){const dx=[1,-1,0,0,1,1,-1,-1][k],dz=[0,0,1,-1,1,-1,1,-1][k],X=x+dx,Z=z+dz;if(X<0||Z<0||X>=gx||Z>=gz)continue;const j=Z*gx+X;if(cells[j]||k>3&&(cells[z*gx+X]||cells[Z*gx+x]))continue;const c=gs[i]+(k>3?1.414:1);if(c<gs[j]-1e-4){gs[j]=c;pr[j]=i;push(c+hc(j),j)}}}
  if(!ok)return [];const P=[];for(let i=e;i>=0;i=pr[i])P.push({x:(i%gx+.5)*G-34,z:40-((i/gx|0)+.5)*G});P.reverse();P[P.length-1]=b;const o=[];let c=a,k=0;while(k<P.length){let f=k;for(let j=Math.min(P.length-1,k+26);j>k;j--)if(this.walkable(c,P[j])){f=j;break}o.push(P[f]);c=P[f];k=f+1}return o}
 finish(){if(this.bb){this.bm.geometry.dispose();this.bm.geometry=this.bb.geo();this.bb=null}}
 free3(){this.scene.remove(this.g);this.g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.isInstancedMesh)o.dispose()})}
}
