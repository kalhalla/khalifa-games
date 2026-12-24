// Computer against computer over the ten regions. node tools/regions-balance.mjs <battles a region> KEY=value ... (any lever in F)
import {createBattle,step,fixPlan,F} from '../src/duel/sim.mjs'
import {REGIONS,regionPlan,regionPicks} from '../src/duel/regions.mjs'
const N=+process.argv[2]||8;for(const a of process.argv.slice(3)){const [k,v]=a.split('=');F[k]=+v}
let W=0,T=0;const out=REGIONS.map((R,i)=>{let w=0,t=0;for(let seed=1;seed<=N;seed++){const s=createBattle({seed:seed*31+i,plan:fixPlan(regionPlan(i),R.place),auto:true,layout:R.place,def:regionPicks(i)});while(!s.result)step(s);w+=s.result.win===0;t+=s.result.time}W+=w;T+=t;return R.name+' '+w+'/'+N+' '+Math.round(t/N)+'s'})
console.log(process.argv.slice(3).join(' '),'attacker wins',Math.round(100*W/N/10)+'%, average',Math.round(T/N/10)+' s |',out.join(', '))
