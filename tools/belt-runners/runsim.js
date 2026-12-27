// how long do crews last in a run? node runsim.js runs [people=2] [maxRocks=8]
const {start,BOTS}=require('./kit');const N=+process.argv[2]||8,P=+process.argv[3]||2,M=+process.argv[4]||8;
(async()=>{const k=await start(),p=await k.open({w:200,h:300,save:{unlocked:15,stars:[],tut:1}});await p.d(BOTS);
await p.d(`(function(){var BT=bestThreat;window.oneRun=function(mode,seed){window.MODE=mode;bestThreat=mode==='good'?BT:function(q){return Math.random()<0.25?BT(q):null;};NET.role=${P}>1?'host':'solo';for(var i=1;i<${P};i++)players[i].remote=true;DAILY.on=false;lv=0;RUN.on=true;RUN.seed=seed;RUN.hold=0;var out=[];
 for(RUN.n=0;RUN.n<${M};RUN.n++){reset();window.resetPol();var kn=0,gh=0,w=[0,0,0],kk=knock;knock=function(a,b,c,d,e){kn++;kk(a,b,c,d,e);};
  for(i=0;i<9600&&state==='play';i++){for(var j=1;j<${P};j++){var q=window.pol(j);players[j].netIn={x:q.x,z:q.z,at:performance.now()};}step(FIXED);for(j=0;j<${P};j++){var r=players[j].respawn>0;if(r&&!w[j])gh++;w[j]=r;}}
  knock=kk;out.push([LV.n+(LV.twist?'+'+LV.twist:''),state,t,RUN.val/RUN.val0,kn,gh,D.lock?'drill':RUN.val<=0?'smash':D.falling?'drift':'time']);if(state!=='won')break;}
 for(i=1;i<3;i++)players[i].remote=false;bestThreat=BT;return JSON.stringify(out);};1})()`);
for(const m of ['casual','good']){const by={},surv=[];let T=0,K=0,G=0,R=0;for(let s=1;s<=N;s++){const o=JSON.parse(await p.d(`window.oneRun('${m}',${s*1237})`));surv.push(o.filter(x=>x[1]==='won').length);for(const [n,st,t,v,kn,gh,why] of o){const b=by[n.split('+')[0]]=by[n.split('+')[0]]||{n:0,w:0,t:0,v:0,why:{}};b.n++;if(st==='won'){b.w++;b.t+=t;b.v+=v;}else b.why[why]=(b.why[why]||0)+1;T+=t;K+=kn;G+=gh;R++;}}
console.log(m,'rocks survived',surv.sort((a,b)=>a-b).join(' '),'| avg',(T/R).toFixed(0)+'s a rock, thrown',(K/R).toFixed(1),'ghosts',(G/R).toFixed(1));for(const n in by){const b=by[n];console.log('   ',n.padEnd(16),b.w+'/'+b.n,b.w?(b.t/b.w).toFixed(0)+'s, '+Math.round(100*b.v/b.w)+'% of price':'',JSON.stringify(b.why));}}
await k.close();})();
