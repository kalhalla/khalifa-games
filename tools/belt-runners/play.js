// balance: node play.js [runs=40] [levels e.g. 1,2,7 or all or daily] [people=1] [upgradeLevel=0]
const {start,BOTS}=require('./kit');const N=+process.argv[2]||40,W=process.argv[3]||'all',H=+process.argv[4]||1,U=+process.argv[5]||0;
(async()=>{const k=await start(),p=await k.open({w:200,h:300});await p.d(BOTS);
const n=await p.d('LEVELS.length'),L=W==='daily'?[-1]:W==='all'?[...Array(n).keys()]:W.split(',').map(x=>x-1);
console.log(`${H} person(s), upgrades ${U}, ${N} runs: win% | median s | %3-star | median s when the diamond came free`);
for(const l of L)for(const m of (H>1?['casual','good']:['idle','casual','good']))console.log(await p.d(`(function(){NET.role=${H}>1?'host':'solo';for(var i=1;i<3;i++)players[i].remote=i<${H};UPG.forEach(function(u){SAVE.up[u.id]=${U};for(var i=1;i<3;i++){players[i].up=players[i].up||{};players[i].up[u.id]=${U};}});window.MODE='${m}';var w=0,ts=[],s3=0,fr=[],why={};
for(var k=0;k<${N};k++){if(${l}<0){DAILY.on=true;DAILY.lv=genDaily(20270101+k);}else{DAILY.on=false;lv=${l};}reset();window.resetPol();SAVE.tut=1;var c=0,f=0;while(state==='play'&&c++<10800){for(i=1;i<${H};i++){var q=window.pol(i);players[i].netIn={x:q.x,z:q.z,at:performance.now()};}step(FIXED);if(!f&&!D.lock)f=t;}
if(f)fr.push(f);if(state==='won'){w++;ts.push(t);if(t<=LV.par)s3++;}else{var y=state==='play'?'stuck':(D.falling?'drift':(LV.hp&&D.hp<=0?'smash':'time'));why[y]=(why[y]||0)+1;}}
var md=function(a){a.sort(function(x,y){return x-y;});return a.length?a[a.length>>1].toFixed(0):'-';};
return (${l}<0?'daily':'L${l+1}').padEnd(6)+'${m}'.padEnd(7)+(Math.round(100*w/${N})+'%').padStart(5)+md(ts).padStart(5)+'s '+(Math.round(100*s3/${N})+'%').padStart(5)+md(fr).padStart(5)+'s  par '+(${l}<0?'-':LV.par)+(w<${N}?'  lost: '+JSON.stringify(why):'');})()`));
await k.close();})();
