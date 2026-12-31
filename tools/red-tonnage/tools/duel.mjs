// node tools/duel.mjs [games]  general against general on every field
import R from './sim.mjs';
const n=+process.argv[2]||1;
for(let map=0;map<3;map++)for(let g=0;g<n;g++)for(const [a,b] of [[1,1],[0,2]]){
 const s=R.createMatch({map,seed:g*77+5,fog:true,pace:[R.HARD[a].pace,R.HARD[b].pace]}),A=[R.createAI(0,a),R.createAI(1,b)];
 let t0=performance.now(),worst=0,sum=0,k=0,peak=0;
 while(!s.over&&s.time<1500){const t=performance.now();R.step(s);for(const q of A)q.think(s,R.DT);s.events.length=0;const d=performance.now()-t;worst=Math.max(worst,d);sum+=d;k++;peak=Math.max(peak,s.units.filter(u=>u.alive).length)}
 console.log(R.MAPS[map].id,`${a}v${b}`,s.over?`win ${s.over.win} at ${(s.time/60).toFixed(1)}m`:'undecided 25m',`lost ${s.side.map(q=>q.lost)} mined ${s.side.map(q=>q.mined|0)} peak ${peak} | tick avg ${(sum/k).toFixed(2)}ms worst ${worst.toFixed(0)}ms`)}
