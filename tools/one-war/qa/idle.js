// How often does each Commander have nothing useful to press? Uses the human-like stand-ins. node qa/idle.js
const fs=require('fs'),vm=require('vm'),p=__dirname+'/../src/',c=vm.createContext({Math,console});vm.runInContext(fs.readFileSync(p+'10-sim.js','utf8')+fs.readFileSync(p+'20-bots.js','utf8'),c);const O=c.OW,B=c.Bots,N=60;
const w={};let won=0,wall=0,T=0,acts=0,blown=0;
for(let s=1;s<=N;s++){const G=O.make({seed:s*91}),C={},D={};let fx=[],run=0;const real=O.cmd;
 for(let i=0;i<30*400&&!['won','lost'].includes(G.phase);i++){B.human(G,C,1/30,'C',fx);B.human(G,D,1/30,'D',fx);G.fx=[];O.step(G,1/30);fx=G.fx.slice();
  const k=G.phase==='wave'?'wave '+G.wave:'breaks',q=w[k]||(w[k]={t:0,idle:0,long:0});
  const foe=G.E.some(e=>e.z>-21),loose=G.O.some(o=>o.k==='c'&&(o.st==='ground'||o.st==='drv'));
  const can=(foe&&G.gcd<=0)||(foe&&G.strikes>0)||G.run||G.cash>=60||(loose&&!G.pad)||(G.phase==='pick'&&!G.picked)||(!G.mark&&!loose&&G.O.some(o=>o.k==='w'&&o.st==='ground'));
  q.t++;if(can)run=0;else{q.idle++;run++;q.long=Math.max(q.long,run);}G.dE={};G.dO={};G.gone=[];}
 won+=G.phase==='won';wall+=G.wall;T+=G.T;acts+=G.st.shots;blown+=G.st.blown;}
console.log('stand-ins together: won',won+'/'+N,'wall',(wall/N).toFixed(0),'secs',(T/N).toFixed(0),'big gun shots',(acts/N).toFixed(0),'blown up',(blown/N).toFixed(1));
for(const k in w)console.log(k.padEnd(8),'nothing to do',(100*w[k].idle/w[k].t).toFixed(0)+'%','longest gap',(w[k].long/30).toFixed(1)+'s');
