// node tools/length.mjs [n]   computer against computer: how long a match lasts and whether either side is favoured
import R from './live.mjs';const N=+process.argv[2]||4;let w=[0,0],all=[];
for(let map=0;map<3;map++)for(let i=0;i<N;i++){const s=R.makeLive({map,seed:100+i*37+map}),a=[R.createAI(0,1),R.createAI(1,1)];const t0=Date.now();
 while(!s.over&&s.time<1500){R.step(s);R.late(s);for(const q of (i&1?a:[a[1],a[0]]))q.think(s,R.DT);s.events.length=0}
 if(s.over)w[s.over.win]++;all.push(s.time/60);console.log(R.MAPS[map].name,'winner',s.over?.win,(s.time/60).toFixed(1)+' min','ms/tick',((Date.now()-t0)/s.tick).toFixed(2),'units',s.units.filter(u=>u.alive).length)}
console.log('wins',w,'average',(all.reduce((a,b)=>a+b)/all.length).toFixed(1));
