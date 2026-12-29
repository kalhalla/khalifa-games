// Plays whole battles in Node with bots, to check neither half can win alone. node qa/balance.js [battles]
const fs=require('fs'),vm=require('vm'),p=__dirname+'/../src/';
const c=vm.createContext({Math,console});vm.runInContext(fs.readFileSync(p+'10-sim.js','utf8')+fs.readFileSync(p+'20-bots.js','utf8'),c);
const O=c.OW,B=c.Bots,N=+process.argv[2]||60;
// slack: the share of two-second spells in which that player does nothing useful
function play(seed,C,D,slack=0){const rs=[0,0];let q=seed;const rn=()=>(q=(q*16807)%2147483647)/2147483647;const G=O.make({seed}),mc={},md={};let ev=0,byt=0,died=0;const w={};let mx=0,calm=0,wt=0;
  for(let i=0;i<30*400&&G.phase!=='won'&&G.phase!=='lost';i++){if(slack&&i%60===0){rs[0]=rn()<slack;rs[1]=rn()<slack;if(rs[1])O.cmd(G,'D',{k:'in',x:rn()-.5,z:rn()-.5});}if(C&&!rs[0])B.commander(G,mc,1/30);if(D&&!rs[1])B.driver(G,md,1/30);O.step(G,1/30);ev+=Object.keys(G.dE).length+Object.keys(G.dO).length;
    for(const e of G.E)if(!isFinite(e.x+e.z+e.hp))throw Error('NaN enemy');if(!isFinite(G.drv.x+G.drv.z+G.drv.y))throw Error('NaN driver');
    mx=Math.max(mx,G.E.length);if(G.phase==='wave'){wt++;if(G.E.filter(e=>e.z>-34).length<2)calm++;}G.dE={};G.dO={};G.fx=[];G.gone=[];w[G.wave]=G.wall;}
  return {r:G.phase,T:G.T,wave:G.wave,wall:G.wall,w,st:G.st,ev:ev/G.T,mx,calm:100*calm/wt};}
for(const [n,C,D,sl] of [['both',1,1],['both, 30% slack',1,1,.3],['both, 50% slack',1,1,.5],['commander only',1,0],['driver only',0,1],['nobody',0,0]]){
  const R=[];for(let s=1;s<=N;s++)R.push(play(s*77,C,D,sl));const av=f=>(R.reduce((a,r)=>a+f(r),0)/N).toFixed(1);
  console.log(n.padEnd(16),'won',R.filter(r=>r.r==='won').length+'/'+N,'stuck',R.filter(r=>r.r!=='won'&&r.r!=='lost').length,'secs',av(r=>r.T),'reached wave',av(r=>r.wave),'wall',av(r=>r.wall),'| wall after w1',av(r=>r.w[1]),'w2',av(r=>r.w[2]??0),'| planted',av(r=>r.st.planted),'scrap',av(r=>r.st.scrap),'blown',av(r=>r.st.blown),'stolen',av(r=>r.st.stolen),'flung',av(r=>r.st.flung),'changes/s',av(r=>r.ev),'most foes',Math.max(...R.map(r=>r.mx)),'calm share of waves',av(r=>r.calm)+'%');}
