// Plays test battles with random vehicle picks and reports how each vehicle changes its side's chance of winning.
import {createBattle,step,F} from '../src/duel/sim.mjs'
import {FLEET} from '../src/duel/fleet.mjs'
import {REGIONS,regionPlan} from '../src/duel/regions.mjs'
const N=+process.argv[2]||600;let q=99;const r=n=>Math.floor((q=(Math.imul(q,1664525)+1013904223)>>>0)/4294967296*n)
const st=FLEET.map(()=>[0,0]),reg=REGIONS.map(()=>[0,0,0]),why={}
for(let g=0;g<N;g++){const i=g%10,att=[r(48),r(48),r(48)],def=[r(48),r(48),r(48)],s=createBattle({seed:g+1,plan:regionPlan(i),layout:REGIONS[i].place,auto:true,att,def})
 while(!s.result)step(s);const w=s.result.win===0?1:0;reg[i][0]++;reg[i][1]+=w;reg[i][2]+=s.result.time;why[s.result.why+s.result.win]=(why[s.result.why+s.result.win]||0)+1
 // margin: share of force left, attacker minus defender
 const m=(s.result.left[0]/s.start[0]-s.result.left[1]/s.start[1]);for(const v of att){st[v][0]++;st[v][1]+=m+w-.5}for(const v of def){st[v][0]++;st[v][1]-=m+w-.5}}
console.log('BASE',F.BASE_HP,JSON.stringify(why));console.log(reg.map((a,i)=>REGIONS[i].name+' '+Math.round(100*a[1]/a[0])+'% '+Math.round(a[2]/a[0])+'s').join(', '))
const mean=st.reduce((a,b)=>a+b[1]/b[0],0)/48
console.log(FLEET.map((v,i)=>[v.id+' '+v.name+' '+v.tool,st[i][1]/st[i][0]-mean]).sort((a,b)=>a[1]-b[1]).map(([n,x])=>n+' '+x.toFixed(2)).join(' | '))
if(process.argv[3]==='json')console.log(JSON.stringify(Object.fromEntries(FLEET.map((v,i)=>[v.id,+(st[i][1]/st[i][0]-mean).toFixed(3)]))))
