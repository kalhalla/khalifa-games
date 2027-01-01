// the battle. Runs without graphics so it can be tested thousands of times faster than play.
import * as G from './world.js';
export const LEN=840;                          // seconds of play; the clock runs 08:40 to 15:50, first light to dusk
// n elements, hp each, metres a second (battle time runs fast), soft/hard damage each element a second, range, sight
export const T={
 inf:{n:96,hp:1,veh:0,spd:3.9,soft:.0068,hard:.0042,rng:480,hr:380,see:620,ur:52,sym:'inf'},
 para:{n:84,hp:1,veh:0,spd:4.3,soft:.0088,hard:.0055,rng:500,hr:420,see:680,ur:50,sym:'inf'},
 at:{n:32,hp:1,veh:0,spd:4.0,soft:.003,hard:.034,rng:420,hr:1150,see:800,ur:40,sym:'at'},
 cr3:{n:14,hp:12,veh:1,arm:1,spd:6.0,soft:.052,hard:.19,rng:1000,hr:1250,see:850,ur:62,sym:'tank'},
 boxer:{wh:1,n:12,hp:6,veh:1,arm:.6,spd:7.6,soft:.055,hard:.04,rng:850,hr:800,see:800,ur:60,sym:'mech'},
 ajax:{n:12,hp:7,veh:1,arm:.7,spd:7.2,soft:.062,hard:.055,rng:950,hr:950,see:1150,ur:62,sym:'recce'},
 mor:{n:8,hp:2,veh:0,spd:3.8,soft:.004,hard:0,rng:200,hr:0,see:400,ur:40,sym:'mor',rear:1},
 archer:{wh:1,n:6,hp:4,veh:1,arm:.2,spd:7.0,soft:.004,hard:0,rng:200,hr:0,see:350,ur:60,sym:'art',rear:1},
 mlrs:{n:4,hp:5,veh:1,arm:.3,spd:6.4,soft:.004,hard:0,rng:200,hr:0,see:350,ur:50,sym:'mlrs',rear:1},
 ad:{wh:1,n:4,hp:5,veh:1,arm:.3,spd:7.0,soft:.02,hard:0,rng:300,hr:0,see:600,ur:50,sym:'ad',rear:1},
 rinf:{n:100,hp:1,veh:0,spd:3.9,soft:.0062,hard:.0036,rng:460,hr:360,see:560,ur:54,sym:'inf'},
 vdv:{n:86,hp:1,veh:0,spd:4.3,soft:.0082,hard:.005,rng:480,hr:400,see:620,ur:50,sym:'inf'},
 t90:{n:10,hp:11,veh:1,arm:1,spd:6.0,soft:.05,hard:.16,rng:980,hr:1150,see:750,ur:58,sym:'tank'},
 t80:{n:10,hp:10,veh:1,arm:.95,spd:6.4,soft:.05,hard:.15,rng:950,hr:1100,see:720,ur:58,sym:'tank'},
 bmp3:{n:11,hp:6,veh:1,arm:.55,spd:6.8,soft:.06,hard:.05,rng:850,hr:900,see:700,ur:60,sym:'mech'},
 btr:{wh:1,n:11,hp:5,veh:1,arm:.45,spd:7.8,soft:.052,hard:.018,rng:800,hr:600,see:700,ur:60,sym:'mech'},
 tos:{n:3,hp:8,veh:1,arm:.8,spd:5.4,soft:.0,hard:0,rng:0,hr:0,see:500,ur:36,sym:'mlrs'},
};
// support the commander calls for
export const SUP={
 arty:{name:'155 mm',sub:'Archer battery',cd:30,r:115,need:'archer'},
 mort:{name:'Mortars',sub:'81 mm',cd:15,r:62,need:'mor'},
 gmlrs:{name:'GMLRS',sub:'guided rockets',cd:58,r:70,need:'mlrs'},
 heli:{name:'Apache',sub:'AH-64E pair',cd:75,r:330},
 fpv:{name:'FPV drones',sub:'strike swarm',cd:26,r:240},
 recon:{name:'Recon drone',sub:'eyes on',cd:34,r:620},
};
export const OBJ=[
 {id:'hq',n:'Royal Infirmary HQ',p:[640,1690],v:3},{id:'spr',n:'Springburn',p:[720,360],v:1},{id:'red',n:'Red Road',p:[1880,335],v:1},
 {id:'gas',n:'Provan Gasworks',p:[1985,1290],v:1.2},{id:'bar',n:'Barlinnie',p:[2965,1255],v:1},{id:'car',n:'Carntyne',p:[3110,1880],v:1},
 {id:'alx',n:'Alexandra Park',p:[1930,1640],v:1.3},{id:'den',n:'Dennistoun',p:[1430,2010],v:1.5},{id:'par',n:'Celtic Park',p:[2110,2720],v:1.1},
];
const EDGE={n:[700,12],nw:[250,12],m80:[2935,12],ne:[3740,140],e:[3745,1388],a8:[3745,1830],a89:[3745,2690]};
const UKO=[ // battalion, company, type, place
 ['2 SCOTS','A Coy','inf',[1900,360]],['2 SCOTS','B Coy','inf',[740,330]],['2 SCOTS','C Coy','inf',[1690,1010]],
 ['4 SCOTS','A Coy','inf',[2960,1225]],['4 SCOTS','B Coy','inf',[3090,1850]],['4 SCOTS','C Coy','inf',[2560,1190]],['4 SCOTS','D Coy','boxer',[2340,1500]],
 ['6 SCOTS','A Coy','inf',[1450,1990]],['6 SCOTS','B Coy','inf',[690,1640]],['6 SCOTS','C Coy','inf',[2150,2660]],
 ['RTR','A Sqn','cr3',[1160,760]],['RTR','B Sqn','cr3',[2480,1730]],
 ['HCR','A Sqn','ajax',[1330,560]],['HCR','B Sqn','ajax',[2700,2240]],
 ['2 SCOTS','Javelin','at',[960,300]],['4 SCOTS','Javelin','at',[3010,1330]],['6 SCOTS','Javelin','at',[2600,1960]],
 ['2 SCOTS','Mortars','mor',[720,1180]],['4 SCOTS','Mortars','mor',[1900,1700]],
 ['19 Regt RA','127 Bty','archer',[430,2680]],['19 Regt RA','13 Bty','archer',[620,2860]],['3 RHA','C Bty','mlrs',[800,2790]],
 ['16 Regt RA','Sky Sabre','ad',[560,2300]],['12 Regt RA','Stormer','ad',[1830,1790]],
];
const UKR=[ // reinforcements: second, then as above
 [215,'3 SCOTS','A Coy','inf',[20,1890],[900,1500]],[215,'3 SCOTS','B Coy','inf',[20,2060],[1180,2060]],[222,'3 SCOTS','C Coy','inf',[20,1960],[760,1560]],
 [390,'RTR','C Sqn','cr3',[20,2330],[1000,2150]],[395,'3 PARA','A Coy','para',[20,1890],[900,1650]],[400,'3 PARA','B Coy','para',[20,2060],[1200,1900]],
];
const RUO=[
 [0,'200th Arctic MRB','1 Bn','rinf','n'],[2,'200th Arctic MRB','2 Bn','rinf','nw'],[5,'200th Arctic MRB','Tank Bn','t80','n'],[14,'200th Arctic MRB','BTR Coy','btr','n'],
 [0,'138th Gds MRB','1 Bn','rinf','e'],[3,'138th Gds MRB','2 Bn','rinf','a8'],[7,'138th Gds MRB','Tank Bn','t80','a8'],[12,'138th Gds MRB','BMP Coy','bmp3','e'],
 [120,'61st Naval Inf','1 Bn','rinf','m80'],[126,'61st Naval Inf','2 Bn','rinf','ne'],[132,'61st Naval Inf','BTR Coy','btr','m80'],[140,'61st Naval Inf','Tank Coy','t80','m80'],[150,'61st Naval Inf','3 Bn','rinf','n'],
 [280,'4th Gds Tank Div','12th Regt','t90','a8'],[290,'4th Gds Tank Div','13th Regt','t90','m80'],[296,'4th Gds Tank Div','423rd MRR','rinf','a8'],[300,'4th Gds Tank Div','BMP Bn','bmp3','a8'],[306,'4th Gds Tank Div','TOS-1A','tos','m80'],[312,'4th Gds Tank Div','2 Bn','rinf','a89'],[318,'4th Gds Tank Div','BMP Coy','bmp3','a89'],[330,'4th Gds Tank Div','3 Bn','rinf','ne'],
 [470,'76th Gds Air Aslt','104th Regt','vdv','n'],[476,'76th Gds Air Aslt','234th Regt','vdv','m80'],[482,'76th Gds Air Aslt','237th Regt','vdv','a8'],[490,'76th Gds Air Aslt','Tank Bn','t90','n'],[496,'76th Gds Air Aslt','BMP Bn','bmp3','m80'],[505,'76th Gds Air Aslt','Reserve','vdv','a89'],[520,'76th Gds Air Aslt','TOS-1A','tos','a8'],
];
export const SKILL={easy:{ru:.92,sup:1.3,rate:.88,name:'Recruit'},normal:{ru:1.5,sup:.9,rate:1.2,name:'Regular'},hard:{ru:1.72,sup:.8,rate:1.32,name:'Veteran'}};
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export class Battle{
 constructor(seed=1,skill='normal'){
  this.R=rng(seed);this.k=SKILL[skill];this.t=0;this.units=[];this.ev=[];this.shots=[];this.helis=[];this.eyes=[];this.uid=1;this.over=null;
  this.dmg=new Float32Array(G.NB);this.ablaze=[];this.cd={};for(const k in SUP)this.cd[k]=0;
  this.obj=OBJ.map(o=>{const [x,z]=G.px(...o.p);return {...o,x,z,own:0,cap:0};});
  this.lost={uk:{men:0,veh:0},ru:{men:0,veh:0}};this.tick2=0;this.nextR=24;this.nextM=75;this.nextG=130;this.nextK=215;this.msgT={};this.low=0;
  for(const [b,c,t,p] of UKO){const u=this.add(0,b,c,t,p);if(u.T.veh){let bs=1e9,o=null;for(let r=0;r<260;r+=20)for(let k=0;k<(r?12:1);k++){const X=u.x+Math.cos(k*.524)*r,Z=u.z+Math.sin(k*.524)*r;let d=0;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++)d+=G.dens(X+i*12,Z+j*12)+(G.kind(X+i*12,Z+j*12)===3?1:0);const q=d/81*900+r;if(q<bs){bs=q;o=[X,Z];}}[u.x,u.z]=o;u.trail=[[u.x,u.z]];u.post=[u.x,u.z];}}
  for(const u of this.units){u.dug=u.type==='inf'?.7:.3;}
  this.rq=UKR.map(r=>[...r]);this.eq=RUO.map(r=>[...r]);
  this.start0=this.units.reduce((s,u)=>s+this.val(u,1),0)+UKR.reduce((s,r)=>s+T[r[3]].n*(T[r[3]].veh?8:1),0);
  this.start1=RUO.reduce((s,r)=>s+T[r[3]].n*(T[r[3]].veh?8:1),0)*this.k.ru;
  this.out1=0;
 }
 val(u,f){return (f?u.n0:u.n)*(u.T.veh?8:1);}
 add(side,b,c,type,p,dest){
  const [x,z]=G.px(...p),t=T[type],n=Math.max(1,Math.round(t.n*(side?this.k.ru:1)));
  const u={id:this.uid++,side,b,c,type,T:t,x,z,h:side?Math.PI:0,n,n0:n,pool:0,mor:100,sup:0,dug:0,path:[],st:'hold',ord:'hold',tg:null,seen:side?-99:1e9,hit:-99,ordT:-99,vis:0,mv:0,fire:0,ax:null,trail:[[x,z]],post:[x,z],ini:0,why:'',hT:-9,smk:-9,smT:0,shl:0,v:0,last:n};
  this.units.push(u);if(dest){const [a,b2]=G.px(...dest);this.order([u],a,b2,'move');u.ordT=-99;}return u;
 }
 say(u,txt,lv=0,key,gap=14){key=key||u?.id+txt;if(this.msgT[key]>this.t-gap)return;this.msgT[key]=this.t;this.ev.push({k:'say',u,txt,lv,x:u?.x,z:u?.z});}
 alive(s){return this.units.filter(u=>u.side===s&&u.n>0);}
 // orders -----------------------------------------------------------------
 order(us,x,z,how){
  const n=us.length,r=n>1?55*Math.sqrt(n):0;let cx=0,cz=0;for(const u of us){cx+=u.x/n;cz+=u.z/n;}
  const a=Math.atan2(z-cz,x-cx);
  us.map((u,i)=>[u,i]).forEach(([u,i])=>{
   if(u.st==='broken'||u.n<=0)return;
   let ox=0,oz=0;if(n>1){const row=i%2,k=(i-(n-1)/2)*95;ox=-Math.sin(a)*k-Math.cos(a)*row*(u.T.rear?160:40);oz=Math.cos(a)*k-Math.sin(a)*row*(u.T.rear?160:40);}
   let tx=Math.max(G.X0+30,Math.min(-G.X0-30,x+ox)),tz=Math.max(G.Z0+30,Math.min(-G.Z0-30,z+oz));
   [tx,tz]=this.settle(u,tx,tz);
   u.path=G.path(u.x,u.z,tx,tz,u.T.veh);u.dest=[tx,tz];u.post=[tx,tz];u.st='move';u.ord=how;u.dug=0;u.ordT=this.t;u.why='';u.hT=-9;});
 }
 // still carrying out the player's move order, or (end) just finishing it. Its own ideas wait until 5 seconds after it gets there
 told(u,end){return !u.side&&!u.why&&(end||u.path.length>0)&&(u.ord==='move'||u.ord==='assault');}
 // the same, but the unit's own idea. how: move, assault, rev (back out, still facing them)
 self(u,x,z,how,why,rest=14){x=Math.max(G.X0+30,Math.min(-G.X0-30,x));z=Math.max(G.Z0+30,Math.min(-G.Z0-30,z));if(G.kind(x,z)===3)return false;u.path=how==='rev'?[[x,z]]:G.path(u.x,u.z,x,z,u.T.veh);u.dest=[x,z];u.st='move';u.ord=how;u.dug=Math.min(u.dug,.2);u.why=why;u.ini=this.t+rest+this.R()*6;u.hT=-9;u.trail=how==='rev'?[[u.x,u.z]]:u.trail;return true;}
 settle(u,x,z){let b=-1e9,o=[x,z];for(let i=0;i<13;i++){const r=i?(i<7?28:56):0,a=i*1.047,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(G.kind(X,Z)===3)continue;
  const d=G.dens(X,Z),s=(u.T.veh?-d*3:G.urban(X,Z)*1.2-Math.max(0,d-.5)*2)-r*.006;if(s>b){b=s;o=[X,Z];}}return o;}
 dig(us){for(const u of us)if(u.st!=='broken'){u.path=[];u.st='dig';u.ord='dig';u.ordT=this.t;u.post=[u.x,u.z];u.why='';}}
 back(us){const h=this.obj[0];for(const u of us){if(u.st==='broken')continue;const d=Math.hypot(h.x-u.x,h.z-u.z)||1,m=Math.min(d,520);
  this.order([u],u.x+(h.x-u.x)/d*m,u.z+(h.z-u.z)/d*m,'back');}}
 batt(k){const n=SUP[k].need;if(!n)return 1;let a=0,b=0;for(const u of this.units)if(u.side===0&&u.type===n){b+=u.n0;if(u.st!=='broken')a+=u.n;}return b?a/b:0;}
 call(k,x,z){
  if(this.cd[k]>0||this.over)return false;const q=this.batt(k);if(q<=0)return false;
  this.cd[k]=SUP[k].cd/this.k.sup;const src=this.units.find(u=>u.side===0&&u.n>0&&u.type===SUP[k].need),R=this.R;
  if(k==='arty')this.salvo(0,'he',x,z,Math.max(6,Math.round(26*q)),105,5,10,src);
  if(k==='mort')this.salvo(0,'mor',x,z,Math.max(4,Math.round(18*q)),55,2.6,6,src);
  if(k==='gmlrs')this.salvo(0,'gm',x,z,Math.max(1,Math.round(4*q)),24,6.5,2.4,src);
  if(k==='heli')this.heli(0,x,z);
  if(k==='fpv')this.swarm(0,x,z,8);
  if(k==='recon')this.eyes.push({x,z,t:this.t+46,r:SUP.recon.r});
  this.ev.push({k:'call',s:k,x,z,q});return true;
 }
 salvo(side,kind,x,z,n,sp,delay,over,src){const R=this.R;
  for(let i=0;i<n;i++){const a=R()*6.283,r=Math.sqrt(R())*sp,t0=this.t+delay*.25+over*i/n*(.8+R()*.4);
   this.shots.push({kind,side,x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,x0:src?src.x:side?3400:-3200,z0:src?src.z:side?-3000:1500,t0,t1:t0+delay*.8,far:!src,i});}}
 swarm(side,x,z,n){const R=this.R;const c=this.units.filter(u=>u.side!==side&&u.n>0&&Math.hypot(u.x-x,u.z-z)<(side?200:SUP.fpv.r+u.T.ur)).sort((a,b)=>(b.T.veh?1:0)-(a.T.veh?1:0)||Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z)).slice(0,3);
  for(let i=0;i<n;i++){const u=c.length?c[i%c.length]:null,a=R()*6.283,r=R()*(u?u.T.ur*.7:SUP.fpv.r*.5);
   this.shots.push({kind:'fpv',side,x:(u?u.x:x)+Math.cos(a)*r,z:(u?u.z:z)+Math.sin(a)*r,x0:x+(side?500:-500)+R()*160,z0:z+(side?-420:420)+R()*160,t0:this.t+.4+i*.55,t1:this.t+5+i*.55,tu:u?.id,ox:Math.cos(a)*r,oz:Math.sin(a)*r,dud:R()<.3});}}
 heli(side,x,z){const far=Math.hypot(x-(side?-G.X0+200:G.X0-250),z-(side?z-900:1500))/84+27;for(let i=0;i<2;i++)this.helis.push({id:this.uid++,side,x:side?-G.X0+200:G.X0-250,z:side?z-900+i*90:1500+i*90,y:75,h:0,tx:x+(i?70:-70),tz:z+(i?50:-50),hp:10,till:this.t+far,out:0,fire:0,i,rk:0});}
 scar(b,v,x,z){const o=this.dmg[b.id];if(o>=1||v<=0)return;const n=Math.min(1,o+v);this.dmg[b.id]=n;this.dirty=1;if(v>.05)this.ev.push({k:'chip',b,v,x,z});
  if(o<.15&&n>=.15&&n<.45&&this.R()<.6){const a={b,t:this.t+55+this.R()*45};this.ablaze.push(a);this.ev.push({k:'alight',b,t:a.t});}
  if(o<.45&&n>=.45)this.ev.push({k:'burn',b});}
 blast(x,z,r,ps,ph,side,kind){
  for(const u of this.units){if(u.n<=0)continue;const d=Math.hypot(u.x-x,u.z-z),R=r+u.T.ur;if(d>R)continue;
   const k=(1-d/R)*Math.min(1,1.15*r*r/(r*r+u.T.ur*u.T.ur*.55)),c=this.cover(u);
   if(u.T.veh)this.hurt(u,u.n*u.T.hp*k*ph*(1.25-u.T.arm*.45)*(.6+c*.4)*(1-u.dug*.35),side,1);else this.hurt(u,u.n*k*ps*c*(1-u.dug*.5)*(u.mv>.3?1.25:1),side,1);
   u.sup=Math.min(1,u.sup+k*(kind==='mor'?.13:.26));u.hit=this.t;u.shl+=kind==='mor'?.4:.8;}
  G.near(x,z,r*.8,(b,q)=>{const s=b.st===3?.3:b.st===2?.8:1,v=(1-q/(r*.8+.1))*(r/38)*(ph*2.2+.2)*s*(kind==='mor'?.35:1);this.scar(b,v,x,z);});
  this.ev.push({k:'boom',x,z,r,kind,side});
 }
 cover(u){if(u.cT!==(this.t|0)||u.cv===undefined){u.cT=this.t|0;u.ub=G.urban(u.x,u.z);u.wd=G.woods(u.x,u.z);u.cv=u.T.veh?1-.28*u.ub-.12*u.wd:1-.66*u.ub-.3*u.wd*(1-u.ub);}return u.cv;}
 hurt(u,d,by,ind){
  if(u.n<=0)return;if(u.side===1)d*=1;u.pool+=d;let k=0;while(u.pool>=u.T.hp&&u.n>0){u.pool-=u.T.hp;u.n--;k++;}
  if(!k)return;const L=this.lost[u.side?'ru':'uk'];if(u.T.veh)L.veh+=k;else L.men+=k;
  u.mor-=k/u.n0*(u.T.veh?78:92)*(u.dug>.6?.8:1);this.ev.push({k:'loss',u,n:k,ind});
  if(u.n<=u.n0*.09){const w=u.n;u.n=0;if(w){if(u.T.veh)L.veh+=w;else L.men+=w;}this.ev.push({k:'gone',u});this.say(u,u.side?'destroyed':'is no longer an effective unit',u.side?1:2,'g'+u.id);}
 }
 // -------------------------------------------------------------------------
 step(dt){
  if(this.over)return;this.t+=dt;const t=this.t;
  for(const k in this.cd)if(this.cd[k]>0)this.cd[k]=Math.max(0,this.cd[k]-dt);
  while(this.rq.length&&this.rq[0][0]<=t){const r=this.rq.shift(),u=this.add(0,r[1],r[2],r[3],r[4],r[5]);this.say(u,'has arrived from the west',1,'r'+u.b,40);}
  while(this.eq.length&&this.eq[0][0]/this.k.rate<=t){const r=this.eq.shift(),e=EDGE[r[4]],q=(this.R()-.5)*120,u=this.add(1,r[1],r[2],r[3],r[4][0]==='n'||r[4]==='m80'?[e[0]+q,e[1]]:[e[0],e[1]+q]);u.ax=r[4];this.out1+=this.val(u,1);this.say(null,{n:'Enemy column on Springburn Road',nw:'Enemy column on Carlisle Street',m80:'Enemy armour coming down the M80',ne:'Enemy crossing at Hogganfield Loch',e:'Enemy moving along the M8',a8:'Enemy column on Edinburgh Road',a89:'Enemy column at Shettleston'}[r[4]],2,'x'+r[4],60);}
  for(const u of this.units)if(u.n>0)this.move(u,dt);
  this.tick2-=dt;if(this.tick2<=0){this.tick2+=.5;for(const a of this.ablaze){const o=this.dmg[a.b.id];if(o<.45){this.dmg[a.b.id]=o+.0019;this.dirty=1;if(o+.0019>=.45)this.ev.push({k:'burn',b:a.b});}}this.ablaze=this.ablaze.filter(a=>a.t>this.t&&this.dmg[a.b.id]<.45);this.fight(.5);this.hold(.5);this.enemy();this.minds();}
  this.fly(dt);
  for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i];if(t>=s.t0&&!s.on){s.on=1;this.ev.push({k:'launch',s});}
   if(t<s.t1)continue;this.shots.splice(i,1);this.land(s);}
  this.eyes=this.eyes.filter(e=>e.t>t);
 }
 land(s){
  if(s.tu){const u=this.units.find(q=>q.id===s.tu);if(u&&u.n>0){s.x=u.x+s.ox;s.z=u.z+s.oz;}
   if(s.dud){this.ev.push({k:'dud',x:s.x,z:s.z});return;}
   if(u&&u.n>0){if(u.T.veh)this.hurt(u,5.5*(1.2-u.T.arm*.35),s.side,1);else this.hurt(u,4*this.cover(u)*(1-u.dug*.4),s.side,1);u.sup=Math.min(1,u.sup+.12);u.hit=this.t;}
   this.ev.push({k:'boom',x:s.x,z:s.z,r:9,kind:'fpv',side:s.side});return;}
  const K={he:[30,.3,.085],mor:[17,.24,.012],gm:[46,.72,.3],grad:[27,.26,.05],tos:[62,.6,.12],isk:[70,.8,.42],ger:[30,.5,.2],kal:[60,.75,.38]}[s.kind];
  if((s.kind==='isk'||s.kind==='ger'||s.kind==='kal')&&s.shot){this.ev.push({k:'inter',s});return;}
  this.blast(s.x,s.z,K[0],K[1],K[2],s.side,s.kind);
 }
 move(u,dt){
  u.sup=Math.max(0,u.sup-dt*(u.dug>.5?.11:.075));if(this.t-u.hit>7&&u.st!=='broken')u.mor=Math.min(100,u.mor+dt*(u.dug>.5?1.5:1));
  if(u.sup>.72)u.mor-=dt*.55;
  if(u.st==='broken'){u.mor+=dt*(this.t-u.hit>5?2.4:.5);if(u.mor>52){u.st='hold';u.path=[];if(!u.side)this.say(u,'has rallied and is back under command',1);}}
  else if(u.mor<20){u.st='broken';u.tg=null;u.dug=0;this.breakTo(u);if(!u.side)this.say(u,'is breaking! Falling back',2);else this.say(u,'is breaking',1);}
  if(u.st==='dig')u.dug=Math.min(1,u.dug+dt/(u.T.veh?26:16));else if(!u.path.length)u.dug=Math.min(.55,u.dug+dt/60);
  let go=u.path.length>0;
  if(go&&u.st!=='broken'&&u.ord!=='back'&&u.ord!=='rev'){
   const q=u.tg;                       // stop and fight when it makes sense, push on when told to assault
   if(q&&q.n>0){const d=Math.hypot(q.x-u.x,q.z-u.z),lim=u.ord==='assault'?90:u.T.veh?u.rngE*.72:u.rngE*.62;if(d<lim)go=false;}
   if(u.ord!=='assault'&&u.sup>.62)go=false;
   if(u.T.veh&&u.smk>this.t&&this.told(u))go=true;                // the commander sent us: keep driving while the smoke hides us
   // having stopped to fight, finish the thought before getting up again
   if(!go)u.hT=this.t;else if(this.t-u.hT<2.6)go=false;
  }
  u.shl=Math.max(0,u.shl-dt*.28);
  const v0=u.mv;u.mv=0;
  if(go){let s=u.T.spd*(1-u.sup*.5)*(u.st==='broken'?1.15:u.ord==='back'?1.1:u.ord==='rev'?.55:1);const ac=u.T.veh?1.5:9;s=u.v=Math.min(s,u.v+ac*dt);s*=dt;const kd=G.kind(u.x,u.z);if(u.T.veh&&kd!==1)s*=.72;else if(kd===2)s*=.75;
   while(s>0&&u.path.length){const [a,b]=u.path[0],dx=a-u.x,dz=b-u.z,d=Math.hypot(dx,dz);if(d>1&&u.ord!=='rev')u.h=Math.atan2(dx,-dz);
    if(d<=s){u.x=a;u.z=b;s-=d;u.path.shift();}else{u.x+=dx/d*s;u.z+=dz/d*s;s=0;}}
   u.mv=1;const L=u.trail[u.trail.length-1];if(Math.hypot(L[0]-u.x,L[1]-u.z)>7){u.trail.push([u.x,u.z]);if(u.trail.length>46)u.trail.shift();}
   if(!u.path.length){if(this.told(u,1))u.ordT=this.t;if(u.st==='move')u.st='hold';if(u.ord==='back'||u.ord==='rev'||u.why)u.ord='hold';u.v=0;if(u.why&&!u.T.veh)u.st='dig';}
  }else{u.v=0;if(u.tg&&u.tg.n>0){const a=Math.atan2(u.tg.x-u.x,-(u.tg.z-u.z));let d=a-u.h;d=Math.atan2(Math.sin(d),Math.cos(d));u.h+=d*Math.min(1,dt*1.2);}}
 }
 breakTo(u){const h=this.obj[0];let x,z;if(u.side){const e=G.px(...EDGE[u.ax||'m80']);const d=Math.hypot(e[0]-u.x,e[1]-u.z)||1;x=u.x+(e[0]-u.x)/d*Math.min(d,700);z=u.z+(e[1]-u.z)/d*Math.min(d,700);}
  else{const d=Math.hypot(h.x-u.x,h.z-u.z)||1,m=Math.min(d,650);x=u.x+(h.x-u.x)/d*m;z=u.z+(h.z-u.z)/d*m;}
  u.path=G.path(u.x,u.z,x,z,u.T.veh);}
 fight(dt){
  const A=this.alive(0),B=this.alive(1),t=this.t;
  for(const b of B){for(const a of A){const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<a.T.see*1.05){const s=a.T.see*(b.T.veh?1.15:1)*(b.mv?1.1:.85)*(1-G.urban(b.x,b.z)*.35);if(d<140||(d<s&&G.screen(a.x,a.z,b.x,b.z)<2.2)){b.seen=t;break;}}}
   for(const e of this.eyes)if(Math.hypot(e.x-b.x,e.z-b.z)<e.r)b.seen=t;for(const h of this.helis)if(!h.side&&Math.hypot(h.x-b.x,h.z-b.z)<700)b.seen=t;}
  for(const u of this.units){u.fire=0;if(u.n<=0)continue;
   const E=u.side?A:B;let best=null,bs=0,br=0;
   if(!(u.T.soft||u.T.hard))continue;
   for(const e of E){if(!u.side&&e.seen<t-6)continue;const d=Math.hypot(e.x-u.x,e.z-u.z),r0=e.T.veh?u.T.hr:u.T.rng;if(!r0||d>r0)continue;
    const sc=G.screen(u.x,u.z,e.x,e.z),r=Math.max(130,r0*Math.exp(-sc*.42));if(d>r)continue;
    const p=e.T.veh?u.T.hard:u.T.soft;if(!p)continue;
    const s=p*(e.T.veh?1/e.T.hp*3:1)*(1.15-.75*d/r)*(e===u.tg?1.3:1)*(e.T.veh===1&&u.T.arm>=.9?1.5:1);if(s>bs){bs=s;best=e;br=r;}}
   if(best&&!u.tg&&u.side===0&&t-(u.con||-99)>45){u.con=t;this.say(u,'in contact: '+{rinf:'infantry',vdv:'airborne infantry',t90:'T-90M tanks',t80:'T-80BVM tanks',bmp3:'BMP-3s',btr:'BTR-82As',tos:'TOS-1A'}[best.type],2,'c'+u.id,45);}
   u.tg=best;if(best)u.rngE=br;
  }
  for(const u of this.units){const e=u.tg;if(u.n<=0||!e||e.n<=0||u.st==='broken')continue;
   const d=Math.hypot(e.x-u.x,e.z-u.z);let p=u.n*(e.T.veh?u.T.hard:u.T.soft)*(1.15-.7*d/u.rngE)*(1-u.sup*.68)*(u.mv?(u.T.veh?.62:.35):1)*(.72+.28*u.mor/100);
   if(e.T.veh){p*=(1.3-e.T.arm*.42)*(1-e.dug*.25)*this.cover(e);if(!u.T.veh&&e.ub>.45&&d<230)p*=1.7;}
   else p*=this.cover(e)*(1-e.dug*.48)*(e.mv?1.45:1);
   if(e.smk>t)p*=.42;if(u.smk>t)p*=.6;if(e.hd&&!e.mv)p*=.8;
   if(u.T.veh&&!e.T.veh&&this.cover(e)<.6)p*=.8;
   this.hurt(e,p*dt*(.7+this.R()*.6),u.side);e.sup=Math.min(1,e.sup+dt*Math.min(.09,p*(e.T.veh?.02:.05)));e.hit=t;u.fire=1;
   if(this.R()<dt*.05*(u.T.arm>=.9?u.n*.5:u.T.veh?1:.3))G.near(e.x+(this.R()-.5)*60,e.z+(this.R()-.5)*60,8,b=>{this.scar(b,.22,e.x,e.z);});
  }
  // keep companies from standing on top of each other
  for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++)this.apart(A[i],A[j]);for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++)this.apart(B[i],B[j]);
 }
 apart(a,b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),D0=a.T.veh&&b.T.veh?105:66;if(d>D0||a.st==='dig'&&b.st==='dig')return;const k=(D0-d)*.05,x=d>1?dx/d:1,z=d>1?dz/d:0;
  if(!a.mv&&a.st!=='dig'&&G.kind(a.x-x*k,a.z-z*k)!==3){a.x-=x*k;a.z-=z*k;}if(!b.mv&&b.st!=='dig'&&G.kind(b.x+x*k,b.z+z*k)!==3){b.x+=x*k;b.z+=z*k;}}
 hold(dt){
  let uk=0;
  for(const o of this.obj){let a=0,b=0;for(const u of this.units){if(u.n<=0||u.st==='broken'||u.T.rear)continue;const d=Math.hypot(u.x-o.x,u.z-o.z);if(d<210){if(u.side)b+=u.n/u.n0;else a+=u.n/u.n0;}}
   o.con=a>0&&b>0;const w=b>0&&a===0?1:a>0&&b===0?0:-1;
   if(w>=0&&w!==o.own){o.cap+=dt/(o.id==='hq'?20:11);if(o.cap>=1){o.cap=0;o.own=w;this.ev.push({k:'take',o});}}else o.cap=Math.max(0,o.cap-dt/14);
   if(!o.own)uk++;}
  this.held=uk;const A=this.units.reduce((s,u)=>u.side?s:s+this.val(u),0)+this.rq.reduce((s,r)=>s+T[r[3]].n*(T[r[3]].veh?8:1),0),B=this.units.reduce((s,u)=>u.side?s+this.val(u):s,0)+this.eq.reduce((s,r)=>s+T[r[3]].n*(T[r[3]].veh?8:1),0)*this.k.ru;
  this.sA=A/this.start0;this.sB=B/this.start1;
  if(this.obj[0].own)this.end(0,'The headquarters at the Royal Infirmary has fallen.');
  else if(this.sA<.17)this.end(0,'Your force is spent. The line has gone.');
  else if(uk<=2&&(this.low+=dt)>45)this.end(0,'Almost all of the east end is lost. The city cannot be held.');
  else if(this.sB<.16&&!this.eq.length)this.end(1,'The attack is broken. They are pulling back along the M80.');
  else if(this.t>=LEN){if(uk<4)this.end(0,'Dusk. You held the headquarters, and little else. The east end is gone.');else this.end(1,uk>=7?'Dusk. The line held almost everywhere.':'Dusk. Glasgow is still standing.');}
  if(uk>2)this.low=0;
 }
 end(w,why){if(this.over)return;const h=this.held,g=w?(h>=8||this.sB<.16&&h>=6?'Decisive victory':h>=5?'Victory':'Costly victory'):'Defeat';this.over={win:w,why,grade:g,held:h,t:this.t,score:Math.round((w?400:0)+h*60+(1-this.sB)*600+this.sA*300)};this.ev.push({k:'over'});}
 enemy(){
  const t=this.t,R=this.R,B=this.alive(1),A=this.alive(0);
  for(const u of B){if(u.st==='broken')continue;if((u.think||0)>t||u.why&&u.path.length)continue;u.think=t+5+R()*4;
   if(u.type==='tos'){const q=A.filter(a=>!a.T.rear).sort((a,b)=>Math.hypot(a.x-u.x,a.z-u.z)-Math.hypot(b.x-u.x,b.z-u.z))[0];if(!q)continue;const d=Math.hypot(q.x-u.x,q.z-u.z);
    if(d<850){u.path=[];u.st='hold';if((u.rl||0)<t){u.rl=t+34;this.salvo(1,'tos',q.x,q.z,Math.max(2,Math.round(6*u.n/u.n0)),60,3,3,u);this.say(null,'Thermobaric rockets incoming! '+q.c+', '+q.b,2,'tos',20);}}
    else if(!u.path.length)this.order([u],q.x+(u.x-q.x)/d*700,q.z+(u.z-q.z)/d*700,'move');continue;}
   if(u.path.length&&t-u.ordT<70)continue;
   let b=null,bs=1e9;for(const o of this.obj){if(o.own===1&&!o.con)continue;let s=Math.hypot(o.x-u.x,o.z-u.z)/o.v;if(o.id==='hq')s+=t<330?2600:t<560?500:-250;let f=0;for(const k of B)if(k!==u&&k.goal===o.id)f++;s+=f*150;if(s<bs){bs=s;b=o;}}
   if(!b)b=this.obj[0];u.goal=b.id;const d=Math.hypot(b.x-u.x,b.z-u.z);
   if(d<120&&!u.tg)continue;
   if(u.n<u.n0*.33&&u.tg){this.dig([u]);u.think=t+18;continue;}
   if(u.tg&&u.sup>.5){continue;}
   const arm=B.some(k=>k!==u&&k.T.arm>=.9&&Math.hypot(k.x-u.x,k.z-u.z)<330);
   const gd=A.filter(a=>!a.T.rear&&a.st!=='broken'&&a.seen>t-30&&Math.hypot(a.x-b.x,a.z-b.z)<230);
   // tanks wait outside a defended district for their infantry, and shoot into it while they wait
   if(u.T.arm>=.9&&gd.length&&d>230&&d<560&&G.urban(b.x,b.z)>.2&&!B.some(k=>!k.T.veh&&k.st!=='broken'&&Math.hypot(k.x-b.x,k.z-b.z)<d)&&(u.held||0)<50){u.held=(u.held||0)+u.think-t;u.path=[];u.st='hold';u.ord='hold';continue;}
   // infantry do not all come down the same street: some go round and come in from the side nobody is watching
   if(!u.T.veh&&gd.length&&d>260&&d<900&&u.fl!==b.id&&R()<.6){u.fl=b.id;const m=gd[0],mx=b.x-u.x,mz=b.z-u.z;let bq=null,bv=-1e9;for(const sg of [-1,1]){const x=b.x-mz/d*330*sg-mx/d*40,z=b.z+mx/d*330*sg-mz/d*40;if(Math.abs(x)>-G.X0-60||Math.abs(z)>-G.Z0-60||G.kind(x,z)===3)continue;let v=G.urban(x,z)+G.woods(x,z)+R()*.5;for(const a of A)if(!a.T.rear&&a.seen>t-30&&Math.hypot(a.x-x,a.z-z)<260)v-=1;if(v>bv){bv=v;bq=[x,z];}}
    if(bq&&bv>-1){this.order([u],bq[0],bq[1],'move');u.why='working round the flank';continue;}}
   const sx=(R()-.5)*150,sz=(R()-.5)*150;this.order([u],b.x+sx,b.z+sz,!u.T.veh&&(arm||R()<.45)?'assault':'move');
  }
  const front=A.filter(a=>!a.T.rear),rear=A.filter(a=>a.T.rear),q=this.k.rate;
  const pick=l=>l.length?l[R()*l.length|0]:null;
  if(t>this.nextR){this.nextR=t+(19-Math.min(8,t/90))/q;const f=front.filter(a=>B.some(b=>Math.hypot(a.x-b.x,a.z-b.z)<1000)),a=pick(f.length?f:front);
   if(a){if(R()<.42&&t>90)this.salvo(1,'grad',a.x,a.z,26,170,5,5),this.say(null,'Tornado rockets inbound on '+a.b,2,'grad',20);else this.salvo(1,'he',a.x+(R()-.5)*60,a.z+(R()-.5)*60,13,105,5,9);}}
  if(t>this.nextM){this.nextM=t+(62-Math.min(20,t/30))/q;const a=R()<.6&&rear.length?pick(rear):pick(front);if(a){const k=R()<.55?'isk':'kal',n=t>400?2:1;this.salvo(1,k,a.x,a.z,n,45,8,1.2);
    this.say(null,(k==='isk'?'Iskander':'Kalibr')+' launch detected. Impact near '+a.c+', '+a.b,2,'mis',4);this.guard(8);}}
  if(t>this.nextG){this.nextG=t+95/q;const n=5+(t/200|0);for(let i=0;i<n;i++){const a=pick(rear.length?rear:front);if(a)this.salvo(1,'ger',a.x,a.z,1,55,15+i*.7,0);}this.say(null,n+' Geran drones over Cumbernauld, heading in',2,'ger',30);this.guard(16);}
  if(t>this.nextK){this.nextK=t+120/q;const a=pick(front.filter(f=>f.T.veh))||pick(front);if(a){this.heli(1,a.x,a.z);this.say(null,'Ka-52s inbound from the north-east',2,'ka',30);}}
  if(R()<.012*q&&t>60){const a=pick(front.filter(f=>f.T.veh))||pick(front);if(a)this.swarm(1,a.x,a.z,4);}
 }
 // ---- what companies and squadrons do without being told. Both sides have it.
 // 'Dig in' means stay whatever happens. A fresh order is always carried out first. Nobody strays far from where they were put.
 minds(){const t=this.t;for(const u of this.units){if(u.n<=0||u.st==='broken'||(u.mT||0)>t)continue;u.mT=t+1.6+this.R()*1.2;
  const F=[],E=[];for(const q of this.units){if(q.n<=0||q===u)continue;const d=Math.hypot(q.x-u.x,q.z-u.z);if(q.side===u.side){if(d<900&&q.st!=='broken')F.push([q,d]);}else if(d<1400&&(u.side||q.seen>t-7))E.push([q,d]);}
  this.mind(u,F,E,t);u.last=u.n;}}
 // the best of some spots round about: f scores x,z
 find(x,z,r0,r1,n,f,veh){let b=null,bs=-1e9;for(let i=0;i<n;i++){const a=this.R()*6.283,r=r0+(r1-r0)*this.R(),X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r,k=G.kind(X,Z);if(k===3||G.dens(X,Z)>(veh?.25:.7))continue;const s=f(X,Z,r);if(s>bs){bs=s;b=[X,Z,s];}}return b;}
 mind(u,F,E,t){
  if(u.T.rear){ // guns that have been found move before the next ones land
   if(u.shl>1.1&&!u.path.length&&t>u.ini){const p=this.find(u.x,u.z,120,230,10,(x,z)=>-Math.hypot(x-u.post[0],z-u.post[1])*.01-G.urban(x,z),u.T.veh);if(p&&this.self(u,p[0],p[1],'move','changing position',25)){u.shl=0;if(!u.side)this.say(u,'is under counter-battery fire and moving',1,'cb'+u.id,40);}}return;}
  if(u.type==='tos'||t-u.ordT<5||t<u.ini)return;
  const told=u.ord==='dig'&&!u.why&&u.st==='dig',hurtNow=t-u.hit<3,tg=u.tg,inf=!u.T.veh,near=E.length?E.reduce((a,b)=>a[1]<b[1]?a:b):null,off=Math.hypot(u.x-u.post[0],u.z-u.post[1]);
  // how much is pointed at me, against what I and my friends here can do about it
  let th=0,worst=null,wv=0;for(const [q,d] of E)if(q.tg===u){const p=q.n*(u.T.veh?q.T.hard:q.T.soft)*(1.2-q.sup*.6);th+=p;if(p>wv){wv=p;worst=q;}}
  let me=0;if(tg)me=u.n*(tg.T.veh?u.T.hard:u.T.soft);for(const [q,d] of F)if(q.tg&&worst&&q.tg===worst)me+=q.n*(worst.T.veh?q.T.hard:q.T.soft);
  const lose=th/u.T.hp/Math.max(1,u.n),give=worst?me/worst.T.hp/Math.max(1,worst.n):0;
  if(!inf){
   u.hd=0;if(tg){const d=Math.hypot(tg.x-u.x,tg.z-u.z)||1,g=G.ground(u.x,u.z);let r=0;for(const q of [24,42,60])r=Math.max(r,G.ground(u.x+(tg.x-u.x)/d*q,u.z+(tg.z-u.z)/d*q)-g);if(r>.5&&r<4)u.hd=1;}
   if(u.ord!=='assault'&&hurtNow&&worst&&u.n<u.last&&lose>give*1.25&&!(u.ord==='back')){
    if(t>u.smT){u.smk=t+9;u.smT=t+38;this.ev.push({k:'smoke',u});}
    if(this.told(u)){this.say(u,'is taking hits, pushing on behind smoke',1,'rv'+u.id,40);return;}
    if(told||u.ord==='rev')return;const wx=worst.x,wz=worst.z,d=Math.hypot(u.x-wx,u.z-wz)||1;
    const p=this.find(u.x+(u.x-wx)/d*120,u.z+(u.z-wz)/d*120,0,85,14,(x,z)=>Math.min(3,G.screen(wx,wz,x,z))-Math.hypot(x-u.x,z-u.z)*.004,1);
    if(p&&Math.hypot(p[0]-wx,p[1]-wz)>d&&this.self(u,p[0],p[1],'rev','pulling back behind smoke',16)&&!u.side)this.say(u,'is taking hits and backing off behind smoke',1,'rv'+u.id,40);return;}
   if(told)return;
   // tanks do not wait in the street for men with launchers
   const cl=E.find(([q,d])=>!q.T.veh&&d<135&&q.st!=='broken');if(cl&&u.ord!=='assault'&&!u.path.length&&G.urban(cl[0].x,cl[0].z)>.35&&!F.some(([q,d])=>!q.T.veh&&d<150)){const q=cl[0],d=cl[1]||1;const p=this.find(u.x+(u.x-q.x)/d*130,u.z+(u.z-q.z)/d*130,0,60,10,(x,z)=>-G.urban(x,z)*2+(G.screen(q.x,q.z,x,z)<1?1:0),1);if(p&&this.self(u,p[0],p[1],'rev','opening the range',14))return;}
   if(u.path.length||tg)return;
   // nobody in front of me and a friend in trouble: find somewhere I can see what he is fighting
   const h=this.needy(u,F,u.T.arm>=.9?720:640);if(h&&off<330){const q=h.tg||h.near,hr=q.T.veh?u.T.hr:u.T.rng;const p=this.find(u.x+(q.x-u.x)*.3,u.z+(q.z-u.z)*.3,10,260,18,(x,z)=>{const d=Math.hypot(q.x-x,q.z-z);return -G.screen(x,z,q.x,q.z)*1.6-Math.abs(d-hr*.5)*.004-Math.hypot(x-u.x,z-u.z)*.003-G.urban(x,z)*.8-(Math.hypot(x-u.post[0],z-u.post[1])>430?9:0);},1);
    if(p&&p[2]>-3.2&&this.self(u,p[0],p[1],'move','supporting '+h.c,22)){if(!u.side)this.say(u,'is moving up to support '+h.c+', '+h.b,1,'hp'+u.id,50);return;}}
  }else{
   // shelled in the open: not here
   if(u.shl>2.2&&!told&&u.dug<.75&&!u.path.length){const p=this.find(u.x,u.z,70,150,12,(x,z,r)=>G.urban(x,z)*1.6+G.woods(x,z)*.7-r*.004-Math.hypot(x-u.post[0],z-u.post[1])*.004,0);if(p&&this.self(u,p[0],p[1],'move','getting out from under the shells',16)){u.shl=0;return;}}
   // armour coming and nothing here to stop it: into the buildings, where it has to come close
   const ar=E.find(([q,d])=>q.T.arm>=.55&&d<430);if(ar&&!told&&!u.path.length&&u.type!=='at'&&G.urban(u.x,u.z)<.3&&!F.some(([q,d])=>d<330&&q.T.hard>.03)){const q=ar[0];const p=this.find(u.x,u.z,40,230,16,(x,z,r)=>G.urban(x,z)*3+Math.min(2,G.screen(q.x,q.z,x,z))*.5-r*.003-(Math.hypot(x-q.x,z-q.z)<ar[1]*.7?2:0),0);if(p&&G.urban(p[0],p[1])>.35&&this.self(u,p[0],p[1],'move','taking cover from armour',20)){if(!u.side)this.say(u,'is moving into the buildings, armour close',1,'ar'+u.id,45);return;}}
   if(u.st==='hold'&&!u.path.length&&(tg||hurtNow)){u.st='dig';u.why='going to ground';}            // go to ground; still free to move
   if(told||u.path.length){ // told to go somewhere, held up, and the other lot are wavering: rush them
    if(u.path.length&&u.ord==='move'&&tg&&u.sup<.35&&u.mor>60&&(tg.mor<45||tg.n<tg.n0*.45)&&lose<give){u.ord='assault';u.ini=t+15;}return;}
   if(tg)return;
   const h=this.needy(u,F,430);if(h&&off<230&&!this.alone(u)){const q=h.tg||h.near,d=Math.hypot(q.x-h.x,q.z-h.z)||1,sd=((q.x-h.x)*(u.z-h.z)-(q.z-h.z)*(u.x-h.x))>0?1:-1,nx=-(q.z-h.z)/d*sd,nz=(q.x-h.x)/d*sd,R0=(q.T.veh?u.T.hr:u.T.rng)*.55;
    // come in on their side, not behind our own
    const p=this.find(q.x+nx*R0*.8-(q.x-h.x)/d*R0*.5,q.z+nz*R0*.8-(q.z-h.z)/d*R0*.5,0,95,14,(x,z)=>G.urban(x,z)*1.1+G.woods(x,z)*.6-G.screen(x,z,q.x,q.z)*.7-Math.hypot(x-u.x,z-u.z)*.003-(Math.hypot(x-u.post[0],z-u.post[1])>340?9:0),0);
    if(p&&p[2]>-3.5&&this.self(u,p[0],p[1],'move','helping '+h.c,24)){if(!u.side)this.say(u,'is working round the flank to help '+h.c,1,'hp'+u.id,50);return;}}
  }
  // all quiet: back to where the commander wanted us
  if(!u.path.length&&!tg&&off>70&&t-u.hit>18&&!E.some(([q,d])=>d<520)&&!u.side){if(this.self(u,u.post[0],u.post[1],'move','returning to position',10))return;}
 }
 needy(u,F,r){let b=null,bs=.5;for(const [q,d] of F){if(d>r||q.T.rear||!q.tg||q.tg.n<=0)continue;let fo=0,fr=1;for(const k of this.units)if(k.n>0){if(k.tg===q)fo++;if(k!==q&&k.side===q.side&&k.tg===q.tg)fr++;}const s=q.sup*.9+(100-q.mor)*.014+(1-q.n/q.n0)*.8+(fo-fr)*.3-d*.0008-(q.tg.T.veh?u.T.hard<.01?.6:0:0);if(s>bs){bs=s;b=q;}}return b;}
 alone(u){for(const o of this.obj)if(!o.own!==!!u.side&&Math.hypot(u.x-o.x,u.z-o.z)<230)return !this.units.some(q=>q!==u&&q.side===u.side&&q.n>0&&!q.T.rear&&q.st!=='broken'&&Math.hypot(q.x-o.x,q.z-o.z)<230);return false;}
 guard(){ // air defence tries for each inbound missile and drone
  let p=0;for(const u of this.units)if(u.side===0&&u.type==='ad'&&u.n>0)p+=.5*u.n/u.n0;
  for(const s of this.shots)if(s.side&&!s.tried&&(s.kind==='isk'||s.kind==='kal'||s.kind==='ger')){s.tried=1;const c=p*(s.kind==='isk'?.42:s.kind==='kal'?.75:.82);if(this.R()<c){s.shot=1;s.t1=s.t0+(s.t1-s.t0)*(.8+this.R()*.1);}}
 }
 fly(dt){const t=this.t;
  for(const h of this.helis){
   if(t>h.till||h.hp<5){h.out=1;h.tx=h.side?-G.X0+500:G.X0-500;h.tz=h.side?-1500:1500;}
   const dx=h.tx-h.x,dz=h.tz-h.z,d=Math.hypot(dx,dz);const v=Math.min(92,8+d*.35);if(d>14){h.x+=dx/d*v*dt;h.z+=dz/d*v*dt;}else{h.tx+=(this.R()-.5)*120;h.tz+=(this.R()-.5)*120;}
   h.sp=d>14?v/92:.1;let tg=null,bd=620;for(const u of this.units)if(u.side!==h.side&&u.n>0&&(h.side||u.seen>t-8)){const q=Math.hypot(u.x-h.x,u.z-h.z)-(u.T.veh?160:0);if(q<bd){bd=q;tg=u;}}
   const a=tg&&!h.out?Math.atan2(tg.x-h.x,-(tg.z-h.z)):Math.atan2(dx,-dz);let e=a-h.h;e=Math.atan2(Math.sin(e),Math.cos(e));h.h+=e*Math.min(1,dt*2.4);
   h.fire=0;if(tg&&!h.out){h.fire=1;h.tg=tg;this.hurt(tg,(tg.T.veh?1.15*(1.25-tg.T.arm*.35):.6*this.cover(tg))*dt,h.side);tg.sup=Math.min(1,tg.sup+dt*.05);tg.hit=t;if((h.rk-=dt)<=0){h.rk=1.5+this.R()*1.5;this.ev.push({k:'hell',h,u:tg});}}
   if(!h.out||d>400)for(const u of this.units)if(u.side!==h.side&&u.n>0){const q=Math.hypot(u.x-h.x,u.z-h.z);const p=u.type==='ad'?(q<1500?.32*u.n/u.n0:0):!u.T.veh&&q<520?.05:u.T.arm&&q<380?.03:0;if(p&&this.R()<p*dt*.7){h.hp-=5;this.ev.push({k:'sam',u,h});}}
   if(h.hp<=0&&!h.dead){h.dead=1;this.lost[h.side?'ru':'uk'].veh++;this.ev.push({k:'down',h});this.say(null,h.side?'Ka-52 shot down':'We have lost an Apache',h.side?1:2,'dn'+h.id);}
  }
  this.helis=this.helis.filter(h=>!h.dead&&!(h.out&&Math.hypot(h.tx-h.x,h.tz-h.z)<60));
 }
}
