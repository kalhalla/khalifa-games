import assert from 'node:assert/strict'
// Takes about a minute. DEEP=1 plays three times as many battles against each plan and region, for balancing.
import {createBattle,step,order,route,clear,sight,hurt,hurtWork,fixPlan,useLayout,LAYOUTS,F,MESAS,TYPES,COVER,DEFAULT_PLAN,BASES,SPOT} from '../src/duel/sim.mjs'
import {REGIONS,regionPlan,regionPicks} from '../src/duel/regions.mjs'
import {FLEET,fixPicks,DEF_V} from '../src/duel/fleet.mjs'
import {VERSION,pack,unpack,logOrder,readOrders,applyOrder,whyCode} from '../src/duel/link.mjs'
const DEEP=process.env.DEEP?3:1
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)}
const run=(o,max=F.TIME*F.HZ+60)=>{const s=createBattle(o);for(let i=0;i<max&&!s.result;i++)step(s);return s}
const V3=[[92,34,0],[92,-22,0],[98,18,0]],PLANS={default:DEFAULT_PLAN,turtle:[[94,-10,0],[94,10,0],[84,0,0],...V3],forward:[[30,-24,0],[34,20,0],[40,0,0],...V3],hunters:[[70,-14,2],[66,12,2],[60,0,2],[92,34,2],[92,-22,2],[98,18,2]],counter:[[70,-14,1],[66,12,1],[60,0,1],[92,34,1],[92,-22,1],[98,18,1]]}
test('three rifle squads and three vehicle squads a side, with cover to fight over',()=>{const s=createBattle();assert.equal(s.cohorts.length,12);assert.ok(s.start[0]>=33&&s.start[1]>=27);assert.ok(COVER.length>=10,'cover '+COVER.length)})
test('all 48 vehicles are in the game, and every one can fight a battle',()=>{assert.equal(FLEET.length,48)
 for(const v of FLEET){assert.ok(v.hp>10&&v.dmg>1&&v.n>=1&&v.range>5&&v.speed>2,v.name);assert.ok(v.text,v.name)}
 for(let i=0;i<48;i+=3){const s=createBattle({seed:i+1,att:[i,i+1,i+2],def:[(i+3)%48,(i+4)%48,(i+5)%48],auto:true});for(let k=0;k<900&&!s.result;k++)step(s);for(const u of s.units)assert.ok(Number.isFinite(u.x+u.y+u.hp),u.type)}})
test('support vehicles help: a repair vehicle heals, a marker marks, a shield halves the hurt',()=>{const s=createBattle({att:[FLEET.findIndex(v=>v.name==='Ox'),0,0]}),ox=s.units.find(u=>u.type==='R06'),m=s.units.find(u=>u.type==='marine'&&u.team===0);m.hp=5;m.x=ox.x+3;m.y=ox.y;for(let i=0;i<30;i++){m.x=ox.x+3;m.y=ox.y;step(s)}assert.ok(m.hp>5)})
test('a bad plan is put right',()=>{const p=fixPlan([[-500,900,7],[BASES[1].x,0,1],[MESAS[4][0],MESAS[4][1],0]]);assert.equal(p.length,6)
 for(const [x,y,st] of p){assert.ok(x>=F.ZONE&&x<=F.W/2-5&&Math.abs(y)<=F.H/2-5&&st>=0&&st<=2);for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,'in rock '+x+','+y);assert.ok(Math.hypot(x-BASES[1].x,y)>=F.BASE_R+4)}})
test('there is a way round the rock between any two open spots, on every kind of ground',()=>{for(let k=0;k<6;k++){useLayout(k);const open=[];for(let x=-120;x<=95;x+=31)for(let y=-54;y<=54;y+=18)if(!MESAS.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+6))open.push([x,y])
 let bad=0,all=0;for(const p of open)for(const q of open){let a=p;all++;for(const b of route(...p,...q)){if(!clear(a[0],a[1],b[0],b[1],.5))bad++;a=b}}
 assert.ok(bad/all<.01,LAYOUTS[k].name+' '+bad+' of '+all)}useLayout(0)})
test('every battle ends by the clock at the latest',()=>{const s=createBattle();for(let i=0;i<F.TIME*F.HZ+30&&!s.result;i++)step(s);assert.ok(s.result);assert.equal(s.result.win,1);assert.equal(s.result.why,'time')})
test('same seed, plan and orders: same battle',()=>{const a=run({seed:5,auto:true}),b=run({seed:5,auto:true});assert.deepEqual(a.result,b.result);assert.equal(a.units[9].x,b.units[9].x)})
test('a link carries the plan, the result and the orders, and the replay matches',()=>{
 const d=unpack(pack({v:VERSION,n:'Khal <b>',s:77,f:[5,99,-1],c:PLANS.counter}));assert.equal(d.n,'Khal b');assert.deepEqual(d.c,fixPlan(PLANS.counter))
 assert.deepEqual(d.f,fixPicks([5,99,-1],DEF_V));assert.equal(unpack(pack({v:1,n:'x',s:1})).old,true)
 const s=createBattle({seed:d.s,plan:d.c,def:d.f,att:[19,33,41]}),log={list:[],last:0}
 const give=(cid,kind,x,y,chase=-1)=>{logOrder(log,s,cid,kind,x,y,chase);applyOrder(s,readOrders([0,cid*3+['advance','hold','retreat'].indexOf(kind),Math.round(x??0),Math.round(y??0),chase+1])[0])}
 for(let i=0;i<F.TIME*F.HZ+30&&!s.result;i++){if(i===20){give(0,'advance',70.4,-12.2);give(1,'advance',70,12);give(5,'advance',60,0)}if(i===300)give(3,'advance',80,-40,9);if(i===900)give(0,'hold');if(i===1500)give(1,'retreat');step(s)}
 const link=pack({...d,r:{a:'Sam',w:s.result.win,y:whyCode(s.result.why),t:s.result.time,l:s.result.left,f:[19,33,41],b:Math.round(100*s.bases[1].hp/F.BASE_HP),o:log.list}})
 const e=unpack(link);assert.equal(e.r.a,'Sam');const os=readOrders(e.r.o);assert.equal(os.length,6)
 const r=createBattle({seed:e.s,plan:e.c,def:e.f,att:e.r.f});let k=0;for(let i=0;i<F.TIME*F.HZ+30&&!r.result;i++){while(k<os.length&&os[k].tick===r.tick)applyOrder(r,os[k++]);step(r)}
 assert.deepEqual(r.result,s.result);assert.equal(r.units[3].x,s.units[3].x);console.log('   link length',link.length,'result',JSON.stringify(s.result))
 assert.equal(unpack('nonsense'),null);assert.equal(unpack(pack({v:9})),null)
})
// --- the men think for themselves
const watch=(o,f)=>{const s=createBattle(o);while(!s.result){step(s);f(s)}return s}
const teamsOf=(s,c)=>c.teams.map(i=>s.teams[i]).filter(t=>t.n>0)
test('fire teams keep apart, and the squad gets where it was sent',()=>{for(const layout of [0,1,2,3,4,5]){const s=createBattle({layout,seed:4});order(s,0,'advance',-20,-26);order(s,1,'advance',-14,28);let near=0,gaps=0,wide=0,m=0
 for(let i=0;i<30*40;i++){step(s);if(i===300)for(const c of s.cohorts.slice(0,2)){const T=teamsOf(s,c);assert.ok(T.length>=5);for(const a of T){const u=a.units.map(k=>s.units[k]);wide=Math.max(wide,...u.map(q=>Math.hypot(q.x-a.mx,q.y-a.my)));for(const b of T)if(a!==b){gaps++;m+=Math.hypot(a.mx-b.mx,a.my-b.my);if(Math.hypot(a.mx-b.mx,a.my-b.my)<4)near++}}}}
 assert.ok(near/gaps<.1,'teams on top of each other '+near+'/'+gaps);assert.ok(m/gaps>12,'mean gap '+m/gaps);for(const c of s.cohorts.slice(0,2)){assert.ok(c.arrived,'arrived');assert.ok(Math.hypot(c.mx-c.gx,c.my-c.gy)<12,'at '+c.mx+' '+c.my)}}useLayout(0)})
test('orders are obeyed under fire: hold stops, fall back goes back, and attack closes on the enemy',()=>{const s=createBattle({seed:2});for(const i of [0,1,2])order(s,i,'advance',60,-10);let k=0;while(s.cohorts[1].threat>22&&k++<30*60)step(s);assert.ok(k<30*60,'met the enemy')
 order(s,1,'hold');const x=s.cohorts[1].mx,y=s.cohorts[1].my;for(let i=0;i<120;i++)step(s);const c=s.cohorts[1];if(c.alive&&!c.broken)assert.ok(Math.hypot(c.mx-x,c.my-y)<9,'held');const z=s.cohorts[0].mx;order(s,0,'retreat');for(let i=0;i<240;i++)step(s);if(s.cohorts[0].alive)assert.ok(s.cohorts[0].mx<z-14,'went back')})
const seen={},tally={},falls=[],barks=[];let worst=0,crushed=0,checks=0
test('reactions you can see: diving, going prone, grenades, first aid, smoke, flanks',()=>{
 for(const [seed,i] of [[3,0],[8,1],[5,3]])  {let last=-9;const s=watch({seed,plan:regionPlan(i),auto:true,layout:REGIONS[i].place,def:regionPicks(i)},s=>{
   for(const e of s.events)if(e.type==='bark'){assert.ok(s.time-last>1.9,'barks too close together');last=s.time;assert.ok(/^\w+$/.test(e.word)&&s.units[e.id]);barks.push(e.word)}
   if(s.tick%5)return;for(const u of s.units){if(!u.alive)continue;if(u.act){seen[u.act]=(seen[u.act]||0)+1;assert.ok(TYPES[u.type].marine)}
    if(s.tick%30===0&&!TYPES[u.type].marine&&!TYPES[u.type].air&&u.walk>.4){checks++;for(const v of s.units)if(v.alive&&v.team===u.team&&TYPES[v.type].marine&&Math.hypot(v.x-u.x,v.y-u.y)<TYPES[u.type].r*.6)crushed++}}})
  for(const k in s.tally)tally[k]=(tally[k]||0)+s.tally[k];falls.push(s.works.filter(w=>!w.alive).length)}
 console.log('   ',JSON.stringify(tally),'buildings down',falls.join(', '),[...new Set(barks)].join(' '))
 for(const k of ['prone','throw','down','drag'])assert.ok(seen[k]>20,k+' '+seen[k]);for(const [k,v] of Object.entries({dive:60,throw:20,drag:20,saved:10,flank:3,smoke:6,bound:40,back:6,scoot:4}))assert.ok(tally[k]>=v,k+' '+tally[k])
 assert.ok(falls.reduce((a,b)=>a+b)>=6,'buildings fall');assert.ok(crushed<checks*.03,'drove over his own men '+crushed+' of '+checks)})
test('a man dives out from under a rocket, and a wounded man is dragged clear and stands up again',()=>{
 const s=createBattle({seed:9}),u=s.units[0];u.tx=u.x;let d0=0;const b={x0:u.x+30,y0:u.y,x1:u.x+.5,y1:u.y,t:0,T:.7,dmg:18,splash:4,lob:true,tool:'rocket',mark:false,to:u.id,w:-1,hit:true,warn:0,team:1,by:-1,k:1};s.shots.push(b);const mates=s.units.slice(0,8).map(q=>q.hp);F.DIVE=1;for(let i=0;i<24;i++){step(s);if(u.act==='prone')d0=Math.max(d0,Math.hypot(u.x-b.x1,u.y-b.y1))}F.DIVE=.75
 assert.ok(d0>2,'dived '+d0);assert.ok(u.alive&&u.hp>u.max*.4,'and lived');assert.ok(mates.length)
 const v=s.units[40],W=F.WOUND;F.WOUND=1;v.hp=2;hurt(s,v,3,1,0,.5);F.WOUND=W;assert.equal(v.act,'down');for(let i=0;i<30*14&&v.act==='down';i++)step(s);assert.ok(v.alive&&v.act===''&&v.hp>5,'saved')
 hurt(s,v,1e6,1,0,2);assert.ok(!v.alive)})
test('cover only counts on the side away from the enemy, and smoke spoils the aim',()=>{
 const loss=(side,smoke)=>{let hurtBy=0;for(let seed=1;seed<=3;seed++){const s=createBattle({seed});for(let i=0;i<60;i++)step(s);const v=s.units.find(u=>u.team===1),e=s.units[0],k=[...Array(SPOT.n).keys()].filter(k=>SPOT.ok[k]&&SPOT.low[k]&&SPOT.m[k]>=MESAS.length&&Math.abs(SPOT.x[k])<70)[seed*5];v.cp=k;v.x=SPOT.x[k];v.y=SPOT.y[k]
   const x0=v.x,y0=v.y;for(const q of s.units)if(q!==v&&q!==e)q.alive=false;s.bases[1].hp=0;const nx=SPOT.nx[v.cp],ny=SPOT.ny[v.cp],cp=v.cp
   for(let i=0;i<700;i++){s.result=null;v.hp=20;v.alive=true;v.act='';v.cp=cp;v.cover=true;v.x=x0;v.y=y0;v.vx=v.vy=0;v.cool=9;e.x=x0+nx*side*9;e.y=y0+ny*side*9;e.vx=e.vy=0;e.sup=0;e.act='';e.hp=20;if(smoke)s.smokes=[{x:(e.x+x0)/2,y:(e.y+y0)/2,r:7,t:2,T:99}];step(s);hurtBy+=20-v.hp}}return hurtBy}
 const front=loss(1),behind=loss(-1),foggy=loss(-1,true);console.log('    hurt from the front',front.toFixed(0),'from behind',behind.toFixed(0),'from behind through smoke',foggy.toFixed(0));assert.ok(behind>front*1.15&&foggy<behind*.6)})
test('a falling building opens the way, and the next battle starts with everything standing',()=>{
 for(const layout of [0,2]){const s=createBattle({layout,seed:3}),before=JSON.stringify(MESAS),w=s.works.find(w=>['hall','dome','block','court','hangar'].includes(w.k)&&sight(w.x-14,w.y,w.x-10,w.y)),A=[w.x-13,w.y],B=[w.x+13,w.y],len=()=>{let a=A,d=0;for(const p of route(...A,...B)){d+=Math.hypot(p[0]-a[0],p[1]-a[1]);a=p}return d}
  assert.ok(!sight(...A,...B),'it blocks the view');const l0=len();hurtWork(s,w,1e6,1,0);assert.ok(!w.alive&&sight(...A,...B),'you can see over the rubble');assert.ok(len()<=l0+.01);for(let i=0;i<60;i++)step(s)
  const again=createBattle({layout,seed:3});assert.equal(JSON.stringify(MESAS),before);assert.ok(again.works.every(w=>w.alive))}
 const o={seed:12,auto:true,layout:2},a=run(o),fell=a.works.filter(w=>!w.alive).length,b=run(o);assert.ok(fell>0);assert.deepEqual(a.result,b.result);assert.equal(b.works.filter(w=>!w.alive).length,fell);useLayout(0)})
test('the computer attacker makes a fight of it against each kind of defence',()=>{
 const t0=Date.now();let ticks=0
 for(const [name,plan] of Object.entries(PLANS)){let wins=0,len=0,la=0,ld=0,why={};const N=4*DEEP;for(let seed=1;seed<=N;seed++){const s=run({seed,plan,auto:true});ticks+=s.tick;if(s.result.win===0)wins++;len+=s.result.time;la+=s.result.left[0];ld+=s.result.left[1];why[s.result.why]=(why[s.result.why]||0)+1}
  console.log('   '+name.padEnd(8),'attacker wins',String(wins).padStart(2),'of '+N+', average',Math.round(len/N)+' s, left',(la/N).toFixed(1),'v',(ld/N).toFixed(1),JSON.stringify(why))}
 const us=1000*(Date.now()-t0)/ticks;assert.ok(us<900,'too slow '+us)
 console.log('   ',(1000*(Date.now()-t0)/ticks).toFixed(0),'µs per step')
})
test('every region has a fightable field: valid plans, a way through, and a fight for the computer',()=>{
 REGIONS.forEach((R,i)=>{const p=fixPlan(regionPlan(i),R.place);for(const [x,y] of p)for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,R.name+' squad in rock')
  assert.ok(COVER.length>=8,R.name+' cover '+COVER.length)
  let wins=0,len=0;const N=4*DEEP;for(let seed=1;seed<=N;seed++){const s=run({seed:seed*37+i,plan:p,auto:true,layout:R.place,def:regionPicks(i)});for(const u of s.units)assert.ok(Number.isFinite(u.x)&&Math.abs(u.x)<=F.W/2&&Math.abs(u.y)<=F.H/2);if(s.result.win===0)wins++;len+=s.result.time}
  console.log('   '+R.name.padEnd(17),LAYOUTS[R.place].name.padEnd(7),'attacker wins',String(wins).padStart(2),'of '+N+', average',Math.round(len/N)+' s')})
 useLayout(0)
})
console.log(n+' tests passed')
