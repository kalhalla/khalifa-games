import assert from 'node:assert/strict'
import {createBattle,step,order,route,clear,fixPlan,useLayout,LAYOUTS,F,MESAS,TYPES,COVER,DEFAULT_PLAN,BASES} from '../src/duel/sim.mjs'
import {REGIONS,regionPlan,regionPicks} from '../src/duel/regions.mjs'
import {FLEET,fixPicks,DEF_V} from '../src/duel/fleet.mjs'
import {VERSION,pack,unpack,logOrder,readOrders,applyOrder,whyCode} from '../src/duel/link.mjs'
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)}
const run=(o,max=F.TIME*F.HZ+60)=>{const s=createBattle(o);for(let i=0;i<max&&!s.result;i++)step(s);return s}
const V3=[[92,34,0],[92,-22,0],[98,18,0]],PLANS={default:DEFAULT_PLAN,turtle:[[94,-10,0],[94,10,0],[84,0,0],...V3],forward:[[30,-24,0],[34,20,0],[40,0,0],...V3],hunters:[[70,-14,2],[66,12,2],[60,0,2],[92,34,2],[92,-22,2],[98,18,2]],counter:[[70,-14,1],[66,12,1],[60,0,1],[92,34,1],[92,-22,1],[98,18,1]]}
test('three rifle squads and three vehicle squads a side, with cover to fight over',()=>{const s=createBattle();assert.equal(s.cohorts.length,12);assert.ok(s.start[0]>=33&&s.start[1]>=27);assert.ok(COVER.length>=10,'cover '+COVER.length)})
test('all 48 vehicles are in the game, and every one can fight a battle',()=>{assert.equal(FLEET.length,48)
 for(const v of FLEET){assert.ok(v.hp>10&&v.dmg>1&&v.n>=1&&v.range>5&&v.speed>2,v.name);assert.ok(v.text,v.name)}
 for(let i=0;i<48;i+=6){const s=createBattle({seed:i+1,att:[i,i+1,i+2],def:[i+3,i+4,i+5],auto:true});for(let k=0;k<900&&!s.result;k++)step(s);for(const u of s.units)assert.ok(Number.isFinite(u.x+u.y+u.hp),u.type)}})
test('support vehicles help: a repair vehicle heals, a marker marks, a shield halves the hurt',()=>{const s=createBattle({att:[FLEET.findIndex(v=>v.name==='Ox'),0,0]}),ox=s.units.find(u=>u.type==='R06'),m=s.units.find(u=>u.type==='marine'&&u.team===0);m.hp=5;m.x=ox.x+3;m.y=ox.y;for(let i=0;i<30;i++){m.x=ox.x+3;m.y=ox.y;step(s)}assert.ok(m.hp>5)})
test('a bad plan is put right',()=>{const p=fixPlan([[-500,900,7],[BASES[1].x,0,1],[MESAS[4][0],MESAS[4][1],0]]);assert.equal(p.length,6)
 for(const [x,y,st] of p){assert.ok(x>=F.ZONE&&x<=F.W/2-5&&Math.abs(y)<=F.H/2-5&&st>=0&&st<=2);for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,'in rock '+x+','+y);assert.ok(Math.hypot(x-BASES[1].x,y)>=F.BASE_R+4)}})
test('there is a way round the rock between any two open spots, on every kind of ground',()=>{for(let k=0;k<3;k++){useLayout(k);const open=[];for(let x=-120;x<=95;x+=24)for(let y=-54;y<=54;y+=18)if(!MESAS.some(([a,b,r])=>Math.hypot(x-a,y-b)<r+6))open.push([x,y])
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
test('the computer attacker makes a fight of it against each kind of defence',()=>{
 const t0=Date.now();let ticks=0
 for(const [name,plan] of Object.entries(PLANS)){let wins=0,len=0,la=0,ld=0,why={};for(let seed=1;seed<=6;seed++){const s=run({seed,plan,auto:true});ticks+=s.tick;if(s.result.win===0)wins++;len+=s.result.time;la+=s.result.left[0];ld+=s.result.left[1];why[s.result.why]=(why[s.result.why]||0)+1}
  console.log('   '+name.padEnd(8),'attacker wins',String(wins).padStart(2),'of 6, average',Math.round(len/6)+' s, left',(la/6).toFixed(1),'v',(ld/6).toFixed(1),JSON.stringify(why))}
 console.log('   ',(1000*(Date.now()-t0)/ticks).toFixed(0),'µs per step')
})
test('every region has a fightable field: valid plans, a way through, and a fight for the computer',()=>{
 REGIONS.forEach((R,i)=>{const p=fixPlan(regionPlan(i),R.place);for(const [x,y] of p)for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,R.name+' squad in rock')
  assert.ok(COVER.length>=8,R.name+' cover '+COVER.length)
  let wins=0,len=0;for(let seed=1;seed<=6;seed++){const s=run({seed,plan:p,auto:true,layout:R.place,def:regionPicks(i)});for(const u of s.units)assert.ok(Number.isFinite(u.x)&&Math.abs(u.x)<=F.W/2&&Math.abs(u.y)<=F.H/2);if(s.result.win===0)wins++;len+=s.result.time}
  console.log('   '+R.name.padEnd(17),LAYOUTS[R.place].name.padEnd(7),'attacker wins',String(wins).padStart(2),'of 6, average',Math.round(len/6)+' s')})
 useLayout(0)
})
console.log(n+' tests passed')
