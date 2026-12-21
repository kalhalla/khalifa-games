import assert from 'node:assert/strict'
import {createBattle,step,order,route,clear,fixPlan,useLayout,LAYOUTS,F,MESAS,TYPES,COVER,DEFAULT_PLAN,BASES} from '../src/duel/sim.mjs'
import {REGIONS,regionPlan} from '../src/duel/regions.mjs'
import {pack,unpack,logOrder,readOrders,applyOrder,whyCode} from '../src/duel/link.mjs'
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)}
const run=(o,max=F.TIME*F.HZ+60)=>{const s=createBattle(o);for(let i=0;i<max&&!s.result;i++)step(s);return s}
const PLANS={default:DEFAULT_PLAN,turtle:[[44,-12,0],[44,12,0],[40,0,0],[46,22,0]],forward:[[10,-20,0],[10,24,0],[8,2,0],[20,0,0]],hunters:[[30,-10,2],[30,10,2],[20,0,2],[40,0,2]],counter:[[34,-16,1],[34,16,1],[26,0,1],[44,0,1]]}
test('a small field: marines and Meks on each side and cover to fight over',()=>{const s=createBattle();assert.ok(s.start[0]>=15);assert.equal(s.start[1],15);assert.ok(COVER.length>=10,'cover '+COVER.length)})
test('a bad plan is put right',()=>{const p=fixPlan([[-500,900,7],[BASES[1].x,0,1],[MESAS[4][0],MESAS[4][1],0]]);assert.equal(p.length,4)
 for(const [x,y,st] of p){assert.ok(x>=F.ZONE&&x<=F.W/2-6&&Math.abs(y)<=F.H/2-6&&st>=0&&st<=2);for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,'in rock '+x+','+y);assert.ok(Math.hypot(x-BASES[1].x,y)>=F.BASE_R+4)}})
test('routes go round mesas',()=>{for(const [x,y,r] of MESAS){const p=route(x-r-9,y,x+r+9,y);let a=[x-r-9,y];for(const b of p){assert.ok(clear(a[0],a[1],b[0],b[1],1.5));a=b}}})
test('every battle ends by the clock at the latest',()=>{const s=createBattle();for(let i=0;i<F.TIME*F.HZ+30&&!s.result;i++)step(s);assert.ok(s.result);assert.equal(s.result.win,1);assert.equal(s.result.why,'time')})
test('same seed, plan and orders: same battle',()=>{const a=run({seed:5,auto:true}),b=run({seed:5,auto:true});assert.deepEqual(a.result,b.result);assert.equal(a.units[9].x,b.units[9].x)})
test('a link carries the plan, the result and the orders, and the replay matches',()=>{
 const d=unpack(pack({v:1,n:'Khal <b>',s:77,c:PLANS.counter}));assert.equal(d.n,'Khal b');assert.deepEqual(d.c,fixPlan(PLANS.counter))
 const s=createBattle({seed:d.s,plan:d.c}),log={list:[],last:0}
 const give=(cid,kind,x,y,chase=-1)=>{logOrder(log,s,cid,kind,x,y,chase);applyOrder(s,readOrders([0,cid*3+['advance','hold','retreat'].indexOf(kind),Math.round(x??0),Math.round(y??0),chase+1])[0])}
 for(let i=0;i<F.TIME*F.HZ+30&&!s.result;i++){if(i===20){give(0,'advance',30.4,-12.2);give(1,'advance',30,12);give(4,'advance',22,0)}if(i===300)give(3,'advance',40,-25,7);if(i===900)give(0,'hold');if(i===1500)give(1,'retreat');step(s)}
 const link=pack({...d,r:{a:'Sam',w:s.result.win,y:whyCode(s.result.why),t:s.result.time,l:s.result.left,b:Math.round(100*s.bases[1].hp/F.BASE_HP),o:log.list}})
 const e=unpack(link);assert.equal(e.r.a,'Sam');const os=readOrders(e.r.o);assert.equal(os.length,6)
 const r=createBattle({seed:e.s,plan:e.c});let k=0;for(let i=0;i<F.TIME*F.HZ+30&&!r.result;i++){while(k<os.length&&os[k].tick===r.tick)applyOrder(r,os[k++]);step(r)}
 assert.deepEqual(r.result,s.result);assert.equal(r.units[3].x,s.units[3].x);console.log('   link length',link.length,'result',JSON.stringify(s.result))
 assert.equal(unpack('nonsense'),null);assert.equal(unpack(pack({v:2})),null)
})
test('the computer attacker makes a fight of it against each kind of defence',()=>{
 const t0=Date.now();let ticks=0
 for(const [name,plan] of Object.entries(PLANS)){let wins=0,len=0,la=0,ld=0,why={};for(let seed=1;seed<=20;seed++){const s=run({seed,plan,auto:true});ticks+=s.tick;if(s.result.win===0)wins++;len+=s.result.time;la+=s.result.left[0];ld+=s.result.left[1];why[s.result.why]=(why[s.result.why]||0)+1}
  console.log('   '+name.padEnd(8),'attacker wins',String(wins).padStart(2),'of 20, average',Math.round(len/20)+' s, left',(la/20).toFixed(1),'v',(ld/20).toFixed(1),JSON.stringify(why))}
 console.log('   ',(1000*(Date.now()-t0)/ticks).toFixed(0),'µs per step')
})
test('every region has a fightable field: valid plans, a way through, and a fight for the computer',()=>{
 REGIONS.forEach((R,i)=>{const p=fixPlan(regionPlan(i),R.place);for(const [x,y] of p)for(const [mx,my,r] of MESAS)assert.ok(Math.hypot(x-mx,y-my)>=r+3,R.name+' squad in rock')
  assert.ok(COVER.length>=8,R.name+' cover '+COVER.length)
  let wins=0,len=0;for(let seed=1;seed<=10;seed++){const s=run({seed,plan:p,auto:true,layout:R.place});for(const u of s.units)assert.ok(Number.isFinite(u.x)&&Math.abs(u.x)<=F.W/2&&Math.abs(u.y)<=F.H/2);if(s.result.win===0)wins++;len+=s.result.time}
  console.log('   '+R.name.padEnd(17),LAYOUTS[R.place].name.padEnd(7),'attacker wins',String(wins).padStart(2),'of 10, average',Math.round(len/10)+' s')})
 useLayout(0)
})
console.log(n+' tests passed')
