import assert from 'node:assert/strict'
import {createMatch,step,C,KINDS,WAVES,aimPoint,reachOf} from '../src/sim.mjs'
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)}
const run=(s,inputs,max=60*600,until=()=>false)=>{const seen=[];for(let i=0;i<max&&s.phase!=='done';i++){step(s,typeof inputs==='function'?inputs(s):inputs);seen.push(...s.events.map(e=>({...e})));if(until(s))break}return seen}
const play=s=>{while(s.phase==='intro')step(s,[])}

test('every mode reaches a result with computer pilots',()=>{
 for(const mode of ['coop','duel','squad'])for(let seed=1;seed<=12;seed++){
  const s=createMatch({mode,seed});run(s,[])
  assert.equal(s.phase,'done',mode+' seed '+seed+' did not finish');assert.ok(s.result&&s.result.title)
 }
})
test('same seed and inputs give the same match',()=>{
 const a=createMatch({mode:'squad',seed:7}),b=createMatch({mode:'squad',seed:7});run(a,[]);run(b,[])
 assert.equal(JSON.stringify(a),JSON.stringify(b))
})
test('a standard hit removes 21 armour and shells are spaced 0.944 s',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;a.x=-5;a.y=0;b.x=5;b.y=0;a.turret=0;s.crates.forEach(c=>c.hp=0)
 const ev=run(s,[{fire:true},{}],60*3)
 const fires=ev.filter(e=>e.type==='fire'&&e.id===a.id)
 assert.ok(fires.length>=3);assert.equal(b.maxHp-b.hp,21*ev.filter(e=>e.type==='hit').length)
 assert.equal(ev.filter(e=>e.type==='hit')[0].dmg,21)
})
test('fire interval',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 let ticks=[];for(let i=0;i<300;i++){step(s,[{fire:true},{}]);if(s.events.some(e=>e.type==='fire'))ticks.push(i)}
 assert.ok(Math.abs((ticks[2]-ticks[1])/60-.944)<.02)
})
test('a shell cannot skip an enemy standing inside the barrel reach',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;s.crates.forEach(c=>c.hp=0);a.x=0;a.y=0;b.x=2.45;b.y=0;a.turret=0;a.cool=0
 const ev=run(s,[{fire:true},{}],40);assert.ok(ev.some(e=>e.type==='hit'&&e.id===b.id))
})
test('cover absorbs three direct hits then breaks',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots,c=s.crates[0];s.crates.forEach(k=>{if(k!==c)k.hp=0})
 a.x=c.x-6;a.y=c.y;b.x=c.x+6;b.y=c.y;a.turret=0
 const ev=run(s,[{fire:true},{}],60*5,s=>c.hp<=0)
 assert.equal(ev.filter(e=>e.type==='crate').length,2);assert.equal(ev.filter(e=>e.type==='break').length,1);assert.equal(b.hp,120)
})
test('friendly fire is off',()=>{
 const s=createMatch({mode:'squad',seats:['human','human','human','human'],seed:3});play(s)
 const [a,b,c]=s.pilots;s.crates.forEach(k=>k.hp=0);a.x=-10;a.y=0;b.x=-5;b.y=0;c.x=4;c.y=0;s.pilots[3].x=20;s.pilots[3].y=12;a.turret=0
 run(s,[{fire:true}],60*2);assert.equal(b.hp,120);assert.ok(c.hp<120)
})
test('two simultaneous kills make a drawn round with no point',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;s.crates.forEach(k=>k.hp=0);a.x=-6;a.y=0;b.x=6;b.y=0;a.hp=b.hp=10;a.turret=0;b.turret=Math.PI;a.cool=b.cool=0
 const ev=run(s,[{fire:true},{fire:true}],120,s=>s.phase==='outro')
 assert.equal(ev.find(e=>e.type==='end').win,-1);assert.deepEqual(s.score,[0,0])
})
test('first to two round wins takes the match',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3})
 const ev=run(s,s=>{if(s.phase==='play'){const b=s.pilots[1];b.hp=Math.min(b.hp,1);s.crates.forEach(k=>k.hp=0);b.x=s.pilots[0].x+6;b.y=s.pilots[0].y}return [{fire:true},{}]})
 assert.equal(s.phase,'done');assert.deepEqual(s.score,[2,0]);assert.equal(s.result.win,0);assert.equal(ev.filter(e=>e.type==='end').length,2)
})
test('time expiry goes to the side with more surviving armour',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s);s.pilots[1].hp=50
 const ev=run(s,[{},{}],60*80,s=>s.phase==='outro');assert.equal(ev.find(e=>e.type==='end').win,0)
 assert.ok(Math.abs(C.VS_TIME-70)<1e-9)
})
test('dash recharges in 3.28 s and protects briefly',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const a=s.pilots[0];step(s,[{x:1,dash:true},{}]);assert.ok(a.safe>0&&Math.abs(a.dashCd-3.28)<.02)
 const x=a.x;for(let i=0;i<30;i++)step(s,[{x:1},{}]);assert.ok(a.x-x>4)
 step(s,[{x:1,dash:true},{}]);assert.ok(a.dashT<=0,'no second dash while recharging')
})
test('repair pack restores up to 34',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const a=s.pilots[0];a.hp=50;a.x=0;a.y=0;step(s,[]);assert.equal(a.hp,84);assert.equal(s.pack.alive,false)
 const b=s.pilots[1];b.hp=100;s.pack.alive=true;b.x=0;b.y=0;a.x=-15;step(s,[]);assert.equal(b.hp,120)
})
test('co-op: revive after 1.8 s within six metres, back on 64 armour',()=>{
 const s=createMatch({mode:'coop',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;s.pilots.slice(2).forEach(f=>{f.x=22;f.y=12;f.cool=99});a.x=-20;a.y=0;b.x=-15;b.y=0
 b.alive=false;b.hp=0
 for(let i=0;i<60*1.7;i++){step(s,[]);s.pilots.slice(2).forEach(f=>f.cool=99)};assert.equal(b.alive,false)
 for(let i=0;i<20;i++)step(s,[]);assert.equal(b.alive,true);assert.equal(b.hp,64);assert.equal(a.st.revives,1)
})
test('co-op: lost when both pilots fall, and when a wave times out',()=>{
 let s=createMatch({mode:'coop',seats:['human','human'],seed:3});play(s);s.pilots[0].hp=s.pilots[1].hp=0;s.pilots[0].alive=s.pilots[1].alive=false
 run(s,[]);assert.equal(s.result.win,1)
 s=createMatch({mode:'coop',seats:['human','human'],seed:3});play(s);s.timer=.05;run(s,[],400);assert.equal(s.result.win,1)
 assert.equal(C.COOP_TIME,95)
})
test('co-op: three waves, fresh armour each wave, boss wave composition',()=>{
 const s=createMatch({mode:'coop',seats:['human','human'],seed:3})
 const waves=[];run(s,s=>{if(s.phase==='intro'&&waves.at(-1)!==s.wave){waves.push(s.wave);assert.ok(s.pilots.slice(0,2).every(p=>p.hp===120&&p.alive))
   assert.deepEqual(s.pilots.slice(2).map(p=>p.kind),WAVES[s.wave].foes)}
  if(s.phase==='play'){s.pilots[0].hp=77;s.pilots.slice(2).forEach(f=>{if(f.alive){f.hp=0;f.alive=false}})}return []})
 assert.deepEqual(waves,[0,1,2]);assert.equal(s.result.win,0)
})
test('boss mortars warn for 1.78 s; leaving the circle or dashing avoids them',()=>{
 const s=createMatch({mode:'coop',seats:['human','human'],seed:5});play(s)
 const a=s.pilots[0];s.pilots.slice(2).forEach(f=>f.cool=1e9)
 s.mortars.push({id:99,x:a.x,y:a.y,r:C.MORTAR_R,t:C.MORTAR_T,by:0,team:1})
 let t=0;while(s.mortars.length){step(s,[]);s.pilots.slice(2).forEach(f=>f.cool=1e9);t++}
 assert.ok(Math.abs(t/60-1.78)<.03);assert.equal(a.hp,120-C.MORTAR_DMG)
 s.mortars.push({id:100,x:a.x,y:a.y,r:C.MORTAR_R,t:C.MORTAR_T,by:0,team:1});const hp=a.hp
 while(s.mortars.length){step(s,[{y:1}]);s.pilots.slice(2).forEach(f=>f.cool=1e9)};assert.equal(a.hp,hp,'walked out')
 s.mortars.push({id:101,x:a.x,y:a.y,r:C.MORTAR_R,t:.1,by:0,team:1});a.dashCd=0
 step(s,[{dash:true}]);while(s.mortars.length)step(s,[{}]);assert.equal(a.hp,hp,'dash protection')
})
test('shells stop at the range limit',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;s.crates.forEach(k=>k.hp=0);a.x=-15;a.y=0;b.x=-15+reachOf(a)+C.RANGE+KINDS.pilot.r+1.2;b.y=0;a.turret=0
 let ev=run(s,[{fire:true,aim:0},{}],90);assert.equal(b.hp,120);assert.ok(ev.some(e=>e.type==='fizz'))
 assert.equal(aimPoint(s,a).hit,null)
 b.x-=2.4;ev=run(s,[{fire:true,aim:0},{}],120);assert.ok(b.hp<120,'in range');assert.equal(aimPoint(s,a).hit,'pilot')
})
test('manual aim: the turret follows the crosshair, with a small pull onto a near miss',()=>{
 const s=createMatch({mode:'duel',seats:['human','human'],seed:3});play(s)
 const [a,b]=s.pilots;s.crates.forEach(k=>k.hp=0);a.x=0;a.y=0;b.x=10;b.y=0
 run(s,[{aim:Math.PI/2},{}],60);assert.ok(Math.abs(a.turret-Math.PI/2)<.02,'points where told, not at the enemy');assert.equal(a.target,0)
 run(s,[{aim:.06},{}],60);assert.ok(Math.abs(a.turret)<.02,'assist');assert.equal(a.target,b.id)
 run(s,[{},{}],90);assert.ok(Math.abs(a.turret)<.05,'no aim given: turret tracks by itself')
})
test('four independent input slots move four pilots at once',()=>{
 const s=createMatch({mode:'squad',seats:['human','human','human','human'],seed:3});play(s)
 const before=s.pilots.map(p=>[p.x,p.y]);for(let i=0;i<30;i++)step(s,[{y:1},{y:-1},{y:1},{y:-1}])
 s.pilots.forEach((p,i)=>assert.ok(Math.abs(p.y-before[i][1])>1.5,'pilot '+i))
})
test('pilots stay inside the 47 x 26.4 m area',()=>{
 const s=createMatch({mode:'squad',seed:9});run(s,[],60*200,s=>{for(const p of s.pilots)assert.ok(Math.abs(p.x)<=C.W/2&&Math.abs(p.y)<=C.H/2);return false})
})
console.log(n+' tests passed')
