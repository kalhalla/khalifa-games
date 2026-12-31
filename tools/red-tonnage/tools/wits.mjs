// node tools/wits.mjs   does thinking help, is either side favoured, and what does an army do with no orders?
import R from './sim.mjs';
function game(map,seed,la,lb,opt={}){const s=R.createMatch({map,seed,fog:true,pace:[R.HARD[la].pace,R.HARD[lb].pace]}),A=[R.createAI(0,la),R.createAI(1,lb)],jobs={},barks={};
 if(opt.noWave)A[0].next=1e9,A[0].noDef=1;
 while(!s.over&&s.time<1500){R.step(s);if(opt.dumb!=null)s.side[opt.dumb].wits=0;for(const q of A)q.think(s,R.DT);if(opt.dumb!=null)s.side[opt.dumb].wits=0;if(opt.noWave){s.side[0].wits=opt.wits??2;s.side[0].reserve=false}
  if(s.tick%20===0)for(const u of s.units)if(u.alive&&!u.team&&!u.K.haul){const k=u.job?.k||u.order;jobs[k]=(jobs[k]||0)+1}
  for(const e of s.events)if(e.type==='bark')barks[e.text]=(barks[e.text]||0)+1;s.events.length=0}
 return{w:s.over?.win,t:s.time/60,jobs,barks,lost:s.side.map(q=>q.lost)}}
const only=process.argv[3],n=+process.argv[2]||2,show=(name,f)=>{if(only&&!name.includes(only))return[];const L=[];for(let m=0;m<3;m++)for(let g=0;g<n;g++)L.push(f(m,g*131+9));console.log(name.padEnd(44),`side 0 won ${L.filter(l=>l.w===0).length}, side 1 ${L.filter(l=>l.w===1).length}, undecided ${L.filter(l=>l.w==null).length}, avg ${(L.reduce((a,l)=>a+l.t,0)/L.length).toFixed(1)}m`);return L};
show('both think (Foreman v Foreman)',(m,s)=>game(m,s,1,1));
show('side 0 thinks, side 1 does not',(m,s)=>game(m,s,1,1,{dumb:1}));
show('side 1 thinks, side 0 does not',(m,s)=>game(m,s,1,1,{dumb:0}));
for(let l=0;l<3;l++){const L=show(`builds but never orders its army, v ${R.HARD[l].name}`,(m,s)=>game(m,s,1,l,{noWave:1}));if(l<2){const j={},b={};let t=0;for(const x of L){for(const k in x.jobs)j[k]=(j[k]||0)+x.jobs[k],t+=x.jobs[k];for(const k in x.barks)b[k]=(b[k]||0)+x.barks[k]}console.log('   time spent:',Object.entries(j).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+(100*v/t).toFixed(0)+'%').join(', '),'\n   said per game:',Object.entries(b).map(([k,v])=>k+' '+(v/L.length).toFixed(0)).join(' | '))}}
for(let l=0;l<2;l++)show(`same, with thinking off, v ${R.HARD[l].name}`,(m,s)=>game(m,s,1,l,{noWave:1,wits:0}));
