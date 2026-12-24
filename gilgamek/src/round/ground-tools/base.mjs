import {createBattle,step,fixPlan,F} from '../base/src/duel/sim.mjs'
import {REGIONS,regionPlan,regionPicks} from '../base/src/duel/regions.mjs'
for(const i of [0,1,2,3,4,7]){const R=REGIONS[i],p=fixPlan(regionPlan(i),R.place);let w=0,l=0;for(let seed=1;seed<=3;seed++){const s=createBattle({seed,plan:p,auto:true,layout:R.place,def:regionPicks(i)});for(let k=0;k<F.TIME*F.HZ+60&&!s.result;k++)step(s);w+=s.result.win===0;l+=s.result.time/3}console.log('old layouts',R.name,w,'of 3',l|0,'s')}
