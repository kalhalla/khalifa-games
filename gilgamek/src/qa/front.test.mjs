import assert from 'node:assert/strict'
import {createBattle,step,order,route,clear,F,MESAS,TYPES} from '../src/front/sim.mjs'
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)}
test('the field holds hundreds of Meks in cohorts',()=>{const s=createBattle({seed:1});assert.ok(s.units.length>=250);assert.equal(s.cohorts.filter(c=>c.team===0).length,7);console.log('   units',s.units.length,'Dawn',s.start[0],'Ember',s.start[1])})
test('routes go round mesas',()=>{for(const [x,y,r] of MESAS){const p=route(x-r-20,y,x+r+20,y);let a=[x-r-20,y];for(const b of p){assert.ok(clear(a[0],a[1],b[0],b[1],2));a=b}}})
test('an advance order walks a cohort to its goal and keeps Meks out of rock',()=>{
 const s=createBattle({seed:2});s.waves.forEach(w=>w.go=1e9);order(s,3,'advance',-20,40)
 for(let i=0;i<30*70;i++){step(s);if(i%30===0)for(const u of s.units)if(u.alive)for(const [x,y,r] of MESAS)assert.ok(Math.hypot(u.x-x,u.y-y)>=r+TYPES[u.type].r-.01)}
 const c=s.cohorts[3];assert.ok(Math.hypot(c.mx+20,c.my-40)<14,'centre '+c.mx+','+c.my)
})
test('battles resolve; auto-command can hold the gate',()=>{
 const t0=Date.now();let ticks=0
 const run=(auto,seed)=>{const s=createBattle({seed,auto});while(!s.result&&s.time<900){step(s);ticks++}return s}
 const p=run(false,3);assert.ok(p.result,'a passive battle must still end')
 let wins=0,len=0;for(let seed=1;seed<=6;seed++){const s=run(true,seed);assert.ok(s.result,'seed '+seed);if(s.result.win===0)wins++;len+=s.time}
 console.log('   passive player:',p.result.title,'| auto-command wins',wins,'of 6, average',Math.round(len/6),'s,',(1000*(Date.now()-t0)/ticks).toFixed(0),'µs per step');assert.ok(wins>=2)
})
test('same seed, same battle',()=>{const a=createBattle({seed:5,auto:true}),b=createBattle({seed:5,auto:true});for(let i=0;i<3000;i++){step(a);step(b)};assert.deepEqual(a.count,b.count);assert.equal(a.units[40].x,b.units[40].x)})
console.log(n+' tests passed')
