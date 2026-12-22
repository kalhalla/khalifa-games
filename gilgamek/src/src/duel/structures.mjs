// Builds the models for what stands on a battlefield (places.mjs): settlement, industry and transport, all from plain solids with
// enough small parts (ribs, vents, pipes, ladders, lit windows, doors at a marine's height) to hold up when the camera is close.
// Each is made in its own frame: +x along the structure, y up, on the ground at the origin. Marines are 3 m tall, so a storey is 4.6.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const {PI,sin,cos,max,min,abs}=Math,TAU=PI*2
const hex=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]}
const LIT=[1,.72,.2],COOL=[.5,.92,1],RED=hex(0xff5a3c),GREEN=hex(0x74c987)
const STONE=[0xcf9470,0xbd7a57,0xd8a784,0xb56f50].map(hex),ROOF=[0xe0bd9b,0xcfa27e,0xd9b08d].map(hex),TRIM=hex(0x7d4536),DEEP=hex(0x51303a),WHITE=hex(0xece3d6),OFF=hex(0xcfc2b4),METAL=hex(0x918b95),STEEL=hex(0x6a6472),DARK=hex(0x37313d),RUST=hex(0xa6512f),ORANGE=hex(0xe07a35),YELLOW=hex(0xd9a03a),PANEL=hex(0x27345c),PANEL2=hex(0x33477a),TEAL=hex(0x4f8f8c)
export function createKit(seed=1){
 let q=seed>>>0||1;const r=()=>((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296),pick=a=>a[Math.floor(r()*a.length)]
 let list=[]
 const put=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n*3;i+=3){a[i]=c[0];a[i+1]=c[1];a[i+2]=c[2]}g.setAttribute('color',new T.BufferAttribute(a,3));list.push(g);return g}
 // box: size, colour, centre of its base
 const box=(w,h,d,c,x=0,y=0,z=0,ry=0)=>{const g=new T.BoxGeometry(w,h,d);g.translate(0,h/2,0);if(ry)g.rotateY(ry);put(g.translate(x,y,z),c)}
 const cyl=(r1,r2,h,c,x=0,y=0,z=0,n=12,open=false)=>put(new T.CylinderGeometry(r1,r2,h,n,1,open).translate(x,y+h/2,z),c)
 const rod=(x0,y0,z0,x1,y1,z1,w,c,n=5)=>{const a=new T.Vector3(x0,y0,z0),d=new T.Vector3(x1,y1,z1).sub(a),L=d.length(),g=new T.CylinderGeometry(w,w,L,n,1);g.translate(0,L/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(x0,y0,z0);put(g,c)}
 const cap=(R,c,x,y,z,sy=1,n=18,m=7,from=0,len=TAU)=>put(new T.SphereGeometry(R,n,m,from,len,0,PI/2).scale(1,sy,1).translate(x,y,z),c)
 const ball=(R,c,x,y,z,n=10)=>put(new T.SphereGeometry(R,n,7).translate(x,y,z),c)
 // prism with n flat sides, widths at the bottom and top
 const prism=(n,r1,r0,h,c,x=0,y=0,z=0,turn=0)=>put(new T.CylinderGeometry(r1,r0,h,n,1).rotateY(turn).translate(x,y+h/2,z),c)
 // half barrel along x
 const vault=(R,L,c,x,y,z,n=12,sy=1)=>put(new T.CylinderGeometry(R,R,L,n,1,false,0,PI).rotateZ(PI/2).rotateX(-PI/2).scale(1,sy,1).translate(x,y,z),c)
 const around=(n,R,f,a0=0)=>{for(let i=0;i<n;i++){const a=a0+i/n*TAU;f(cos(a)*R,sin(a)*R,-a,i)}}
 // --- small parts shared by everything
 const door=(x,z,ry,w=2.4,h=3.6)=>{const s=sin(ry),c=cos(ry),o=(d,l)=>[x+s*d+c*l,z+c*d-s*l];let p=o(.05,0);box(w+.9,h+.5,.5,TRIM,p[0],0,p[1],ry);p=o(.22,0);box(w,h,.4,DARK,p[0],0,p[1],ry);p=o(.34,0);box(w*.62,.35,.3,LIT,p[0],h*.72,p[1],ry);p=o(.75,0);box(w+1,.22,1.3,OFF,p[0],0,p[1],ry);p=o(.7,0);box(w+1.1,.18,1.2,TRIM,p[0],h+.5,p[1],ry)}
 const windows=(w,y,x,z,ry,n,h=1.1)=>{const s=sin(ry),c=cos(ry);for(let i=0;i<n;i++){const l=(i-(n-1)/2)*(w/n),on=r()<.72;box(w/n*.66,h+.3,.24,TRIM,x+c*l+s*.02,y-.15,z-s*l+c*.02,ry);box(w/n*.5,h,.3,on?LIT:DARK,x+c*l+s*.04,y,z-s*l+c*.04,ry)}}
 const roofUnit=(x,y,z)=>{const k=r();if(k<.4){box(1.9,1,1.4,METAL,x,y,z);cyl(.5,.5,.18,DARK,x,y+1,z,8);box(.14,.7,1.1,DARK,x+.97,y+.15,z)}else if(k<.7){cyl(.75,.75,1.5,OFF,x,y,z,10);cyl(.8,.8,.14,TRIM,x,y+.5,z,10);cap(.75,OFF,x,y+1.5,z,.4,10,3)}else{cyl(.16,.16,1.6,STEEL,x-.4,y,z,6);cyl(.3,.3,.2,STEEL,x-.4,y+1.6,z,6);box(1.4,.6,.9,STEEL,x+.4,y,z)}}
 const dish=(x,y,z,R,ry)=>{cyl(.14,.2,1.2,STEEL,x,y,z,6);const g=new T.SphereGeometry(R,12,4,0,TAU,0,.95).rotateX(PI).translate(0,R,0).rotateX(1).rotateY(ry).translate(x,y+1.3,z);put(g,WHITE);rod(x,y+1.4,z,x+sin(ry)*R*.9,y+1.4+R*.75,z+cos(ry)*R*.9,.06,DARK)}
 const aerial=(x,y,z,h)=>{rod(x,y,z,x,y+h,z,.07,DARK,4);ball(.16,RED,x,y+h,z,6);rod(x-.5,y+h*.7,z,x+.5,y+h*.7,z,.04,DARK,4)}
 const parapet=(w,d,y,c,t=.45,h=.9)=>{box(w,h,t,c,0,y,d/2-t/2);box(w,h,t,c,0,y,-d/2+t/2);box(t,h,d-t*2,c,w/2-t/2,y,0);box(t,h,d-t*2,c,-w/2+t/2,y,0)}
 const ladder=(x,z,h,ry)=>{const s=sin(ry),c=cos(ry);for(const l of [-.35,.35])box(.1,h,.1,STEEL,x+c*l,0,z-s*l,ry);for(let y=.5;y<h;y+=.75)box(.7,.08,.08,STEEL,x,y,z,ry)}
 const stairs=(x,z,ry,n,w=2.2)=>{const s=sin(ry),c=cos(ry);for(let i=0;i<n;i++)box(w,(n-i)*.42,.62,i%2?OFF:ROOF[1],x+s*(i*.6),0,z+c*(i*.6),ry)}
 const buttress=(x,z,ry,h,c,w=.9)=>{const s=sin(ry),k=cos(ry);box(w,h,.9,c,x+s*.3,0,z+k*.3,ry);box(w,h*.55,1.5,c,x+s*.5,0,z+k*.5,ry);box(w+.25,.25,1.15,TRIM,x+s*.3,h,z+k*.3,ry)}
 const storey=(w,h,d,c,y=0)=>{box(w,h,d,c,0,y,0);box(w+.35,.35,d+.35,TRIM,0,y+h-.35,0)}
 const M={
  // habitat dome: ribbed shell on a stone drum, ring of lit windows, airlock tunnel, skylight
  dome(){const R=5.9;cyl(R+.5,R+.9,1,TRIM,0,-.5,0,20);cyl(R,R+.35,2.2,pick(STONE),0,.4,0,20);cyl(R+.15,R+.15,.3,OFF,0,2.5,0,20);cap(R-.1,WHITE,0,2.7,0,.82,20,8)
   around(10,R-.1,(x,z,a)=>{for(let i=0;i<4;i++){const e=i*.36,f=(i+1)*.36;rod(x*cos(e)*1.012,2.7+(R-.1)*.83*sin(e),z*cos(e)*1.012,x*cos(f)*1.012,2.7+(R-.1)*.83*sin(f),z*cos(f)*1.012,.12,OFF,4)}})
   around(10,R+.1,(x,z,a,i)=>{box(.3,.75,1.3,i%4?LIT:DARK,x,1.35,z,a)},.31);cyl(1.3,1.5,.8,METAL,0,2.6+R*.8,0,10);cyl(1,1,.3,COOL,0,3.4+R*.8,0,10)
   vault(1.7,3.6,OFF,R+1.1,1.3,0,10);box(3.6,1.4,3.4,OFF,R+1.1,0,0);for(const x of [R+.2,R+1.4,R+2.5])vault(1.85,.3,TRIM,x,1.3,0,10);box(.4,2.5,2.1,DARK,R+2.8,0,0);box(.3,.4,1.4,LIT,R+3,2,0);box(1.6,.2,3,OFF,R+3.6,0,0)
   for(const s of [-1,1]){cyl(.7,.7,2.4,METAL,-R*.6,0,s*(R*.95),8);cap(.7,METAL,-R*.6,2.4,s*(R*.95),.5,8,3)}aerial(-2,2.6+R*.72,1.5,3)},
  // domed hall on a square arcade, like a small temple of the settlers
  hall(){const w=12.4,c=pick(STONE);box(w+2,.7,w+2,OFF,0,-.2,0);box(w+1,.5,w+1,ROOF[1],0,.5,0);box(w,5,w,c,0,1,0);box(w+.6,.5,w+.6,TRIM,0,5.7,0);box(w-.6,.5,w-.6,pick(ROOF),0,6.2,0)
   for(let k=0;k<4;k++){const a=k*PI/2,s=sin(a),o=cos(a);for(let i=-2;i<=2;i++){const l=i*2.35;if(k===0&&!i)continue;box(1.5,3.1,.35,DEEP,s*w/2+o*l,1.4,o*w/2-s*l,a);cap(.75,DEEP,s*(w/2+.02)+o*l,4.5,o*(w/2+.02)-s*l,1,8,3);if(r()<.6)box(.7,1.6,.45,LIT,s*w/2+o*l,2,o*w/2-s*l,a)}
    for(let i=-3;i<=3;i+=1){const l=i*1.97+0;buttress(s*w/2+o*(l),o*w/2-s*(l),a,4.6,c,.55)}}
   door(0,w/2+.5,0,2.8,4);prism(8,5,5.3,1.7,c,0,6.7,0,PI/8);around(8,4.9,(x,z,a,i)=>box(.35,.9,1.5,LIT,x,7.1,z,a),PI/8*0);cyl(5.05,5.15,.4,TRIM,0,8.3,0,18);cap(4.7,ROOF[0],0,8.6,0,.8,18,7);for(const [y,R] of [[9.6,4.5],[10.7,3.75],[11.6,2.7]])cyl(R*.99,R+.08,.3,TRIM,0,y,0,18);cyl(.8,1.1,1.1,c,0,12.2,0,8);cap(.85,OFF,0,13.3,0,1.2,8,4);aerial(0,14.2,0,2)
   for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){box(1.8,1.6,1.8,c,x*(w/2-.9),6.6,z*(w/2-.9));prism(4,.1,1.4,1.3,TRIM,x*(w/2-.9),8.2,z*(w/2-.9),PI/4)}},
  // carved spire: octagonal stages, niches, turrets
  spire(){const c=pick(STONE);box(11,.8,11,OFF,0,-.2,0);box(9.4,3.4,9.4,c,0,.6,0);box(10,.4,10,TRIM,0,3.9,0);for(const [x,z] of [[1,1],[1,-1],[-1,1],[-1,-1]]){prism(6,1,1.15,5.6,c,x*4.4,.4,z*4.4);prism(6,.05,1.25,2,TRIM,x*4.4,6,z*4.4)}
   let y=4.3;for(const [R,R0,h] of [[3.5,4.1,3.4],[2.6,3.2,3.4],[1.8,2.3,3.2]]){prism(8,R,R0,h,c,0,y,0,PI/8);prism(8,R+.35,R+.35,.35,TRIM,0,y+h,0,PI/8);around(8,(R+R0)/2*.94,(x,z,a,i)=>{box(.3,h*.55,R*.38,i%2?DEEP:LIT,x,y+h*.2,z,a)});y+=h+.35}
   prism(8,.12,1.6,5,ROOF[1],0,y,0,PI/8);for(const k of [.25,.5,.72])cyl(1.6*(1-k)+.12,1.6*(1-k)+.16,.22,TRIM,0,y+5*k,0,8);aerial(0,y+4.8,0,2.2);door(0,4.75,0,2.4,3);stairs(0,5.7,0,3,3)},
  // saucer habitat on legs
  saucer(){const R=5;prism(8,R*.62,R*.92,1.1,OFF,0,1,0);prism(8,R*1.02,R*.95,1.1,WHITE,0,2,0);prism(8,R*.66,R*1.02,1.2,WHITE,0,3.1,0);prism(8,R*.67,R*.67,.25,TRIM,0,4.3,0);cyl(R*.5,R*.56,1.4,METAL,0,4.5,0,16);cyl(R*.53,R*.53,.6,LIT,0,4.8,0,16);cap(R*.48,OFF,0,5.9,0,.55,16,5);cyl(.6,.8,.5,DARK,0,7.1,0,8)
   around(8,R*.98,(x,z,a,i)=>{box(.35,.6,1.7,i%3?LIT:ORANGE,x,2.3,z,a);rod(x*.8,1.4,z*.8,x*1.12,0,z*1.12,.2,STEEL);cyl(.5,.6,.25,DARK,x*1.12,0,z*1.12,8);box(1.7,.16,.3,TRIM,x*.84,3.75,z*.84,a)},PI/8);box(3,.25,2,METAL,R+1,1.1,0);stairs(R+2.6,0,PI/2,3,1.8);dish(-2,5,2.6,1,2);aerial(1.5,6.6,-1,2.6)},
  // vaulted hangar with ribs, sliding doors, lit bay, gantry and vents
  hangar(){const L=25,R=6.2,sy=.92,c=pick([WHITE,OFF,ROOF[0]]);box(L+1.4,.5,R*2+2.4,OFF,0,-.2,0);box(L,1.8,R*2+.6,pick(STONE),0,.3,0);vault(R,L,c,0,2.1,0,16,sy);for(let x=-L/2;x<=L/2+.01;x+=L/7)vault(R+.28,.5,TRIM,x,2.05,0,16,sy)
   for(const s of [-1,1]){box(.4,4.4,8.4,DARK,s*(L/2+.02),.3,0);box(.5,4.2,2.6,s>0?METAL:STEEL,s*(L/2+.15),.3,-2.7);box(.5,4.2,2.6,s>0?METAL:STEEL,s*(L/2+.15),.3,2.9);box(.55,.35,8.8,YELLOW,s*(L/2+.12),4.7,0);box(.3,3.4,2.2,LIT,s*(L/2+.26),.5,.1);box(.4,.5,5,LIT,s*(L/2+.16),5.8,0)
    windows(L*.9,.9,0,s*(R+.32),s>0?0:PI,9,.7);for(let i=0;i<4;i++){const x=(i-1.5)*5.6;box(2.4,.25,1.8,DARK,x,2+R*sy*.72,s*R*.68)}}
   for(let i=0;i<5;i++){const x=(i-2)*4.6;cyl(.55,.55,.9,METAL,x,2.1+R*sy-.15,0,8);cyl(.75,.75,.2,DARK,x,2.1+R*sy+.75,0,8)}box(L*.9,.3,1.1,STEEL,0,2.1+R*sy-.1,1.6);dish(-L*.35,2+R*sy*.8,-2.8,1.1,4);for(const x of [-7,3])ladder(x,R+.6,4,0)},
  // two-storey block: parapet, windows on both floors, outside stair, awning, clutter on the roof
  block(){const w=17,d=10.4,c=pick(STONE),h=4.8;box(w+1.2,.5,d+1.2,OFF,0,-.2,0);storey(w,h,d,c,.3);box(w,.25,d,pick(ROOF),0,h+.3,0);parapet(w,d,h+.3,c)
   {const ux=-w*.2,uw=w*.56,ud=d*.72;box(uw,h-.6,ud,c,ux,h+.4,-.6);box(uw+.4,.35,ud+.4,TRIM,ux,h*2-.3,-.6);box(uw-.6,.2,ud-.6,ROOF[0],ux,h*2+.05,-.6);for(const s of [0,PI])windows(uw*.86,h+1.7,ux,s?-.6-ud/2:-.6+ud/2,s,5);windows(ud*.7,h+1.7,ux-uw/2,-.6,-PI/2,3);roofUnit(ux-2.4,h*2+.2,-1);roofUnit(ux+2,h*2+.2,-.4);aerial(ux+uw/2-.6,h*2+.1,-2.4,3.4)}
   for(const s of [0,PI]){windows(w*.36,1.7,-w*.27,s?-d/2:d/2,s,3);windows(w*.3,1.7,w*.3,s?-d/2:d/2,s,3);for(const x of [-w/2+.3,-w*.05-1.9,w*.05+1.9,w/2-.3])buttress(x,s?-d/2:d/2,s,h*.86,c,.6)}door(0,d/2,0);door(0,-d/2,PI);windows(d*.6,1.7,w/2,0,PI/2,3)
   roofUnit(w*.24,h+.5,-2.4);roofUnit(w*.4,h+.5,1.2);roofUnit(w*.2,h+.5,2.4);box(4.4,.14,2.2,pick([RUST,TEAL,YELLOW]),-w*.27,3.6,d/2+1.1);for(const x of [-w*.27-2,-w*.27+2])cyl(.09,.09,3.6,DARK,x,0,d/2+2.1,5);cyl(.24,.24,h+1.6,METAL,w/2+.4,0,-d*.3,7);for(let i=0;i<8;i++)box(1.5,.2,.62,OFF,w/2-.6-i*.58,(i+1)*.58,d/2+.9);box(.1,1,4.7,DARK,w/2-2.7,h*.6,d/2+1.6,PI/2)},
  // small stone house with a dome or a flat roof
  house(){const w=7.6,c=pick(STONE),h=4.3;box(w+1,.5,w+1,OFF,0,-.2,0);box(w,h,w,c,0,.3,0);box(w+.4,.35,w+.4,TRIM,0,h+.1,0);for(let k=0;k<4;k++){const a=k*PI/2;if(k)windows(w*.62,1.8,sin(a)*w/2,cos(a)*w/2,a,2);for(const l of [-1,1])buttress(sin(a)*w/2+cos(a)*l*(w/2-.3),cos(a)*w/2-sin(a)*l*(w/2-.3),a,h*.8,c,.6)}door(0,w/2,0,2,3.2)
   if(r()<.5){box(w-.5,.3,w-.5,pick(ROOF),0,h+.4,0);cyl(2.5,2.6,.7,c,.4,h+.5,-.3,12);cap(2.4,ROOF[0],.4,h+1.2,-.3,.8,12,5);cyl(.35,.35,.6,TRIM,.4,h+3,-.3,6);roofUnit(-2.5,h+.7,2.4)}
   else{box(w-.4,.25,w-.4,pick(ROOF),0,h+.3,0);parapet(w,w,h+.3,c,.4,.8);box(3.2,2.3,3.2,c,-1.4,h+.5,-1.4);box(3.5,.3,3.5,TRIM,-1.4,h+2.8,-1.4);windows(2,h+1.2,-1.4,.2,0,1);roofUnit(2,h+.55,-1.6);roofUnit(1.6,h+.55,1.8);aerial(2.8,h+.5,2.6,3)}},
  // courtyard: rooms round an open yard, one corner fallen in
  court(){const w=20,d=12,c=pick(STONE),h=4;box(w+.8,.45,d+.8,OFF,0,-.2,0);box(w-7,.06,d-6,ROOF[0],0,.26,0);box(w,h,3,c,0,.2,-d/2+1.5);box(w+.3,.3,3.3,TRIM,0,h+.1,-d/2+1.5);box(w-.5,.2,2.5,pick(ROOF),0,h+.35,-d/2+1.5);for(const s of [-1,1]){box(3.4,h,d-3,c,s*(w/2-1.7),.2,1.5);box(3.7,.3,d-2.8,TRIM,s*(w/2-1.7),h+.1,1.5)}
   for(let i=0;i<9;i++){const x=(i-4)*1.5;if(abs(x)<1.6)continue;box(1.52,i>6?1+r():2.6+r()*.5,.7,c,x,.2,d/2-.35)}for(let i=-2;i<=2;i++){box(1.3,2.5,.3,DEEP,i*2.4,.3,-d/2+3.02);cap(.65,DEEP,i*2.4,2.8,-d/2+3.02,1,8,3);if(i%2)box(.7,1.4,.4,LIT,i*2.4,.7,-d/2+3.04)}
   windows(w*.8,1.8,0,-d/2,PI,7);for(const s of [-1,1])windows(d*.55,1.8,s*w/2,1,s*PI/2,3);cyl(1.5,1.7,.8,OFF,0,.2,1.4,10);cyl(1.2,1.2,.1,COOL,0,.95,1.4,10);roofUnit(-6,h+.5,-d/2+1.5);roofUnit(4,h+.5,-d/2+1.5);roofUnit(w/2-1.7,h+.4,2);for(let i=0;i<5;i++)box(.5+r(),.4+r()*.4,.5+r()*.6,c,w/2-3-r()*3,.1,d/2-1.4-r()*2,r()*3);aerial(-w/2+1,h+.4,4,4)},
  // three pressure tanks with walkways and pipework
  tanks(){box(22,.4,9,OFF,0,-.15,0);for(let i=-1;i<=1;i++){const x=i*7;if(i){cyl(3.1,3.1,5.4,WHITE,x,.5,0,16);cap(3.1,WHITE,x,5.9,0,.42,16,4);for(const y of [1.1,3.1,5.1])cyl(3.2,3.2,.24,i<0?ORANGE:TRIM,x,y,0,16);ladder(x+1,3.35,6,0);cyl(.5,.5,.6,DARK,x,7,0,8)}else{for(const [a,b] of [[1,1],[1,-1],[-1,1],[-1,-1]])rod(x+a*2,0,b*2,x+a*1.7,3,b*1.7,.24,STEEL);ball(3,OFF,x,4.6,0,16);cyl(3.08,3.08,.3,TRIM,x,4.45,0,16);cyl(.6,.6,.7,DARK,x,7.4,0,8)}}
   box(15,.18,1.2,STEEL,0,6.6,0);for(const s of [-1,1])for(let x=-7;x<=7;x+=2)box(.08,.9,.08,DARK,x,6.7,s*.55);for(const s of [-1,1])box(15,.08,.08,YELLOW,0,7.5,s*.55);for(const [z,y] of [[-3.7,.9],[-4.1,1.6]]){rod(-10,y,z,10,y,z,.26,z<-4?RUST:METAL,7);for(const x of [-7,0,7])rod(x,y,z,x,y,-2.4,.2,METAL,6)}for(const x of [-9,-3.5,3.5,9])box(.3,1.7,1.2,STEEL,x,0,-3.9);box(1.8,1.8,1.4,YELLOW,3.6,.2,3.4);box(1,.5,.2,LIT,3.6,1,4.15)},
  // refinery: stacks, columns, a lattice frame and a flare
  refinery(){box(22,.5,12,OFF,0,-.2,0);box(8,4.6,7,pick(STONE),-6,.3,1);box(8.4,.35,7.4,TRIM,-6,4.7,1);box(7.6,.14,6.6,ROOF[1],-6,5.02,1);windows(6,1.8,-6,4.5,0,4);door(-8.6,4.5,0,2,3);roofUnit(-8,5,0);roofUnit(-5,5,2.4)
   for(const [x,z,R,h,c] of [[1.4,-2,1.25,12,WHITE],[4.6,-2.6,.95,9.4,OFF],[-3,-3.4,.8,10.6,METAL]]){cyl(R,R*1.05,h,c,x,.3,z,12);cap(R,c,x,h+.3,z,.7,12,4);for(let y=2.4;y<h;y+=2.6){cyl(R+.55,R+.55,.14,STEEL,x,y,z,12);cyl(R+.6,R+.6,.08,YELLOW,x,y+.8,z,12,true)}ladder(x,z+R+.2,h*.9,0)}
   for(const x of [6.6,10])for(const z of [-4,.4])rod(x,0,z,x,9,z,.17,RUST);for(const y of [3,6,9]){box(3.8,.16,4.8,STEEL,8.3,y,-1.8);for(const z of [-4,.4]){rod(6.6,y-3,z,10,y,z,.09,RUST,4)}rod(6.6,y-3,-4,6.6,y,.4,.09,RUST,4)}cyl(1.1,1.1,2.4,ORANGE,8.3,3.2,-1.8,10);cyl(.9,.9,2,WHITE,8.3,6.2,-1.8,10);cyl(.34,.5,15,STEEL,10.2,0,3.6,8);cyl(.6,.4,.8,DARK,10.2,15,3.6,8);ball(.55,LIT,10.2,16.2,3.6,8);ball(.34,RED,10.2,16.9,3.6,6)
   for(const [y,z,c] of [[1,2.6,RUST],[1.6,3.1,METAL],[2.2,2.6,OFF]]){rod(-2,y,z,9,y,z,.24,c,7);rod(1.4,y,z,1.4,y,-1,.18,c,6)}for(const x of [-.6,3.4,7.4])box(.26,2.5,1.2,STEEL,x,0,2.8);cyl(1.6,1.6,1.9,OFF,4.8,.3,.9,12);cap(1.6,OFF,4.8,2.2,.9,.4,12,3)},
  // greenhouse tunnel: glass over planting beds
  green(){const L=23;box(L+.8,.6,8,OFF,0,-.2,0);for(let i=-1;i<=1;i++)box(L-1,.5,1.5,GREEN,0,.4,i*2.1);vault(3.5,L,hex(0xbfe3cf),0,.4,0,12,.95);for(let x=-L/2;x<=L/2+.01;x+=L/10)vault(3.62,.22,WHITE,x,.4,0,12,.95);for(const a of [.5,1.05,PI/2,PI-1.05,PI-.5])rod(-L/2,.4+3.6*.95*sin(a),3.6*cos(a),L/2,.4+3.6*.95*sin(a),3.6*cos(a),.09,WHITE,4);for(const s of [-1,1]){box(1.6,3,3,OFF,s*(L/2+.6),.2,0);box(.4,2.3,1.6,DARK,s*(L/2+1.3),.2,0);box(.3,.3,1.1,LIT,s*(L/2+1.4),2.6,0)}for(const x of [-6,2,8]){box(1.8,1.3,1.3,METAL,x,.2,4.4);rod(x,1.3,4.4,x,2,3,.2,METAL)}},
  // solar tables, tilted, on posts with cable trays
  solar(){for(let i=0;i<4;i++)for(const z of [-2.3,2.3]){const x=(i-1.5)*5.9;for(const k of [-1.7,1.7])rod(x+k,0,z,x+k,1.9,z,.12,STEEL);const g=(w,h,d,c,dy,dx=0,dz=0)=>put(new T.BoxGeometry(w,h,d).translate(dx,dy,dz).rotateX(.42).translate(x,2,z),c);g(5.3,.14,3.6,METAL,0);for(let a=0;a<4;a++)for(let b=0;b<2;b++)g(1.2,.1,1.62,(a+b)%2?PANEL:PANEL2,.1,(a-1.5)*1.29,(b-.5)*1.74)}rod(-11,.25,0,11,.25,0,.14,DARK,5);box(1.2,1.5,.9,WHITE,11.4,0,0);box(.6,.3,.1,LIT,11.4,.9,.5)},
  // freight containers, stacked, with ribs and doors
  stack(){const one=(x,y,z,c,ry=0)=>{const w=5.8,s=sin(ry),k=cos(ry);box(w,2.5,2.5,c,x,y,z,ry);for(let i=-3;i<=3;i++)box(.16,2.3,2.64,c.map(v=>v*.72),x+k*i*.82,y+.1,z-s*i*.82,ry);for(const e of [-1,1]){box(.12,2.56,2.6,TRIM,x+k*e*w/2,y-.02,z-s*e*w/2,ry);box(.16,2,.1,OFF,x+k*(e*w/2+e*.05),y+.2,z-s*(e*w/2+e*.05)+.5,ry)}},P=[RUST,TEAL,YELLOW,OFF,ORANGE,WHITE];one(-3,0,-1.4,pick(P));one(3.1,0,-1.4,pick(P));one(-2.6,0,1.5,pick(P),.04);one(3.3,0,1.5,pick(P),-.05);one(-2.4,2.55,-1.2,pick(P),.03);one(3.2,2.55,1.3,pick(P));if(r()<.6)one(0,5.1,-.2,pick(P),.12);box(1.4,.9,1.4,YELLOW,-6.4,0,2.8,.3);box(1.2,1.2,1.2,OFF,6.8,0,-2.2,.5)},
  // parked cargo shuttle
  shuttle(){const L=13;for(const [x,z] of [[4,0],[-3,2.6],[-3,-2.6]]){rod(x,1.6,z,x,.2,z,.24,STEEL);cyl(.7,.8,.25,DARK,x,0,z,8)}put(new T.CylinderGeometry(1.9,2.2,L*.62,12).rotateZ(PI/2).scale(1,.78,1.15).translate(-.6,2.9,0),WHITE);put(new T.SphereGeometry(1.95,12,8).scale(1.7,.78,1.13).translate(3.4,2.9,0),WHITE);box(2.2,.8,2.6,DARK,4.5,3.3,0);box(1.7,.5,2.2,COOL,4.75,3.55,0);box(L*.6,.3,.5,ORANGE,-.6,4.45,0)
   for(const s of [-1,1]){put(new T.BoxGeometry(5.4,.4,4.6).translate(0,0,s*2.3).rotateX(s*.12).rotateY(s*.35).translate(-2,2.6,s*1.7),OFF);put(new T.CylinderGeometry(.95,1.1,3.6,10).rotateZ(PI/2).translate(-4,2.7,s*3.1),METAL);put(new T.CylinderGeometry(1.1,.8,.8,10).rotateZ(-PI/2).translate(-6.1,2.7,s*3.1),DARK);put(new T.CylinderGeometry(.6,.6,.1,10).rotateZ(PI/2).translate(-6.5,2.7,s*3.1),LIT);put(new T.BoxGeometry(2.6,2.4,.3).rotateX(s*.35).translate(-4.6,4.9,s*1.7),RUST);for(let i=0;i<4;i++)box(.7,.5,.12,DARK,-2.6+i*1.4,3,s*2.42)}box(3.4,.18,2,STEEL,-6.2,.6,0);box(1.4,.8,1,YELLOW,-6.4,0,5);box(1.4,.8,1,OFF,-4.8,0,5.4,.2)},
  // lattice comms mast with dishes and a hut
  mast(){const H=22,w=1.9,at=y=>w*(1-y/H*.72);box(6.4,.4,6.4,OFF,0,-.15,0);for(let y=0;y<H;y+=2.75){const a=at(y),b=at(y+2.75);for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]])rod(i*a,y,j*a,i*b,y+2.75,j*b,.13,y%5.5?WHITE:RUST,4);for(const [i,j,k,l] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]]){rod(i*a,y,j*a,k*b,y+2.75,l*b,.07,STEEL,4);rod(i*b,y+2.75,j*b,k*b,y+2.75,l*b,.07,STEEL,4)}}aerial(0,H,0,3.6);dish(1,12,.6,1.7,1);dish(-.9,8,-.6,1.3,3.6);dish(.3,16.4,.7,1,.2);box(3,2.6,2.4,STONE[0],3.4,.2,-3);box(3.3,.25,2.7,TRIM,3.4,2.8,-3);box(1,1.9,.2,DARK,3.4,.2,-1.75);box(.9,.4,.2,LIT,2.4,1.7,-1.75);for(const [x,z] of [[9,9],[-9,8],[-2,-11]]){rod(0,18,0,x,0,z,.04,DARK,3);cyl(.4,.5,.5,OFF,x,0,z,6)}},
  // drill rig over a bore, with a mud pit and pipe racks
  drill(){box(11,.4,9,OFF,0,-.15,0);box(6.4,1.5,6.4,STEEL,0,.2,0);box(6.8,.25,6.8,YELLOW,0,1.7,0);for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){rod(i*2.6,1.9,j*2.6,i*.6,16,j*.6,.18,RUST)}for(const y of [4.5,7.5,10.5,13.2]){const k=2.6-(y-1.9)/14.1*2;for(const [i,j,a,b] of [[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]]){rod(i*k,y,j*k,a*k,y,b*k,.1,RUST,4);rod(i*k,y,j*k,a*(k-.42),y+2.7,b*(k-.42),.07,RUST,4)}}box(1.8,1.1,1.8,DARK,0,16,0);cyl(.24,.24,14.6,METAL,0,1.4,0,8);cyl(.75,.75,2,ORANGE,0,6,0,10);box(3,2.4,2.4,WHITE,-4.6,.2,-2.6);box(1.2,.7,.2,LIT,-4.6,1.4,-1.35);for(let i=0;i<5;i++)rod(3.4+i*.42,.6,-3.6,3.4+i*.42,.6,3.6,.18,METAL,6);cyl(1.5,1.5,1.7,TEAL,-4.4,.2,2.6,12);stairs(0,3.5,0,4,2)},
  // gantry crane carrying a container
  crane(){for(const z of [-4.4,4.4]){for(const x of [-2,2])rod(x,0,z,x*.4,9.6,z,.24,YELLOW,6);box(5.4,.5,1,STEEL,0,.1,z);for(const x of [-1.8,1.8])cyl(.5,.5,.6,DARK,x,0,z,8);rod(-1.2,4.6,z,1.2,4.6,z,.14,YELLOW,5)}box(1.4,1,12.6,YELLOW,0,9.5,0);for(let i=-3;i<=3;i++)box(1.5,.5,.3,DARK,0,9.8,i*1.7);box(2,1.2,2,STEEL,0,10.4,1);box(1.8,1.5,1.6,WHITE,1.5,8.2,-3.4);box(.2,.8,1.2,COOL,2.45,8.6,-3.4);for(const x of [-.6,.6])rod(x,9.5,1,x,6.2,1,.05,DARK,4);box(2.5,2.4,5.6,ORANGE,0,3.7,1);for(let i=-3;i<=3;i++)box(2.62,2.2,.14,RUST,0,3.8,1+i*.8);aerial(0,11.6,1,1.6)},
  // raised pipeline: two runs on trestles, a valve now and then
  pipe(){for(const [z,y,R,c] of [[-.55,1.5,.52,OFF],[.65,1.4,.36,RUST]]){rod(-8,y,z,8,y,z,R,c,9);for(let x=-7;x<=7;x+=3.5)rod(x-.12,y,z,x+.12,y,z,R+.12,TRIM,9)}for(let x=-6;x<=6;x+=4){box(.35,1.3,2.4,STEEL,x,0,0);box(.9,.2,2.8,OFF,x,0,0)}cyl(.2,.2,1,DARK,2,1.9,-.55,6);put(new T.TorusGeometry(.5,.09,5,10).rotateX(PI/2).translate(2,2.9,-.55),RED)},
  // concrete barrier line with hazard stripes and lamps
  wall(){for(let i=-2;i<=2;i++){const x=i*2.55;put(new T.CylinderGeometry(.42,1.15,1.7,4,1).rotateY(PI/4).scale(1.55,1,.8).translate(x,.85,0),i%2?OFF:WHITE);box(1.9,.28,.95,i%2?RUST:YELLOW,x,.55,0);if(i%2===0){cyl(.07,.07,1.3,DARK,x,1.5,0,5);ball(.18,LIT,x,2.9,0,6)}}},
  // parked crawler truck
  rover(){for(const s of [-1,1])for(let i=0;i<3;i++)put(new T.CylinderGeometry(.75,.75,.6,10).rotateX(PI/2).translate((i-1)*2,.75,s*1.35),DARK);box(6,.6,2.3,STEEL,0,.9,0);box(2.2,1.7,2.4,WHITE,1.9,1.5,0);box(.3,.9,2,COOL,3,2.1,0);box(3.4,1.5,2.3,pick([ORANGE,TEAL,OFF]),-1.1,1.5,0);for(let i=0;i<4;i++)box(.14,1.5,2.4,TRIM,-2.6+i,1.52,0);box(.2,.3,1.6,LIT,3.1,1.3,0);aerial(1.4,3.2,.8,1.6)}}
 const take=()=>{const g=mergeGeometries(list);list=[];return g}
 return {
  // one structure as a single geometry in its own frame
  make(kind){list=[];M[kind]();return take()},
  // low cover near buildings: crates, drums, a barrier or a pallet of pipe, about marine height
  prop(){list=[];const k=r();if(k<.34){box(2.6,2,2.2,pick([RUST,TEAL,OFF,YELLOW]),0,0,0,r());box(2.7,.16,2.3,TRIM,0,1.95,0);box(1.5,1.2,1.4,pick([OFF,ORANGE]),2,0,.7,.5);box(1.2,1,1.2,STEEL,-.2,2.1,.1,.4)}
   else if(k<.62){for(const [x,z] of [[-.9,-.4],[.2,-.6],[-.3,.6],[1.2,.2]])for(const y of [0,1.35]){if(y&&x>1)continue;cyl(.55,.55,1.3,y?ORANGE:TEAL,x,y,z,9);cyl(.58,.58,.1,DARK,x,y+.6,z,9)}box(3.6,.18,2.6,OFF,0,-.05,0)}
   else if(k<.84){for(let i=-1;i<=1;i++){put(new T.CylinderGeometry(.42,1.1,1.8,4,1).rotateY(PI/4).scale(1.4,1,.8).translate(i*2.1,.9,0),i?WHITE:OFF);box(1.7,.26,.95,YELLOW,i*2.1,.6,0)}}
   else{for(let y=0;y<3;y++)for(let i=0;i<4-y;i++)rod(-2.3,.35+y*.6,(i-(3-y)/2)*.72,2.3,.35+y*.6,(i-(3-y)/2)*.72,.33,pick([METAL,RUST]),8);for(const x of [-1.5,1.5])box(.2,1.9,3,STEEL,x,0,0)}return take()},
  // roadside lamp
  lamp(){list=[];cyl(.3,.4,.4,OFF,0,0,0,6);cyl(.09,.12,5.4,DARK,0,.3,0,6);rod(0,5.6,0,1.5,5.9,0,.08,DARK,5);box(1,.18,.45,DARK,1.6,5.85,0);box(.8,.1,.35,LIT,1.6,5.76,0);return take()},
  // one span of monorail, standing on a pier, drawn along +x for its length
  rail(L){list=[];box(1.9,.9,3,OFF,0,-.3,0);prism(4,.9,1.3,6.4,OFF,0,.4,0,PI/4);box(1.6,.7,3.6,TRIM,0,6.5,0);box(L+.2,.9,1.5,ROOF[0],L/2,7.2,0);box(L+.2,.22,1.9,STEEL,L/2,8.05,0);for(const s of [-1,1])box(L,.14,.12,LIT,L/2,7.5,s*.8);return take()},
  train(){list=[];for(let i=0;i<3;i++){const x=i*9.4-9.4;box(8.8,2.5,2.7,WHITE,x,8.4,0);put(new T.CylinderGeometry(1.35,1.35,8.8,10,1,false,0,PI).rotateZ(PI/2).rotateX(-PI/2).scale(1,.5,1).translate(x,10.9,0),OFF);for(const s of [-1,1]){box(7.8,.8,.1,i===1?LIT:COOL,x,9.5,s*1.36);box(8.8,.35,.1,ORANGE,x,8.7,s*1.36)}box(.7,1.6,1.8,DARK,x+4.7,8.7,0);for(const k of [-2,2])box(1.6,.4,1.4,METAL,x+k,11.4,0)}for(const s of [-1,1]){put(new T.SphereGeometry(1.36,10,6).scale(1.7,.92,1).translate(s*13.7,9.65,0),WHITE);box(.8,.8,1.9,DARK,s*15,9.6,0)}return take()},
  // the beacon: a stepped tower of dark metal and red stone with a light at the top
  beacon(){list=[];box(15,.6,15,OFF,0,-.2,0);for(let k=0;k<4;k++){const a=k*PI/2,s=sin(a),o=cos(a);for(let i=0;i<5;i++)box(3.6,.42*(5-i),.7,ROOF[1],s*(5.9+i*.66),0,o*(5.9+i*.66),a);box(1.9,1.9,1.9,DARK,k<2?6.4:-6.4,.4,k%3?-6.4:6.4)}
   let y=.4;for(let i=0;i<5;i++){const w=11.4-i*1.95;box(w,1.75,w,i%2?hex(0x9a5340):hex(0x7c4238),0,y,0);box(w+.45,.3,w+.45,DARK,0,y+1.6,0);for(let k=0;k<4;k++){const a=k*PI/2;for(let j=-2;j<=2;j++)box(w*.1,.8,.14,(i+j+k)%3?DEEP:LIT,sin(a)*w/2+cos(a)*j*w*.17,y+.45,cos(a)*w/2-sin(a)*j*w*.17,a)}y+=1.9}
   for(const [i,j] of [[1,1],[1,-1],[-1,1],[-1,-1]]){cyl(.5,.7,5.4,DARK,i*6.4,2.2,j*6.4,8);cyl(.6,.6,.7,RED,i*6.4,7.6,j*6.4,8);rod(i*6.4,7.6,j*6.4,i*.9,y+2,j*.9,.07,DARK,4)}
   prism(8,1,1.5,2.4,METAL,0,y,0);cyl(1.25,1.25,.25,DARK,0,y+2.3,0,10);cyl(.95,1.15,1.5,RED,0,y+2.5,0,10);cyl(1.3,1.3,.25,DARK,0,y+4,0,10);cyl(.12,.3,6,DARK,0,y+4.2,0,6);ball(.35,RED,0,y+10.3,0,8);dish(2.2,y-1.9,2.2,1.1,.8);return take()}}
}
