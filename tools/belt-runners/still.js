// full-size stills with the interface on: node still.js outdir "level@sec,..." w h
const {start,BOTS}=require('./kit');const [,,out,list,w,h]=process.argv;(async()=>{const k=await start(),p=await k.open({w:+w,h:+h,save:{unlocked:15,stars:[],tut:1}});await p.d(BOTS);
for(const it of list.split(',')){const [l,s]=it.split('@').map(Number);await p.d(`(function(){for(var i=1;i<3;i++)players[i].remote=false;playLevel(${l-1});SAVE.tut=1;window.resetPol();for(var i=0;i<${Math.round(s*60)};i++){if(state==='play')step(FIXED);sync(FIXED);}draw();})()`);await p.waitForTimeout(150);await p.d('draw()');await p.screenshot({path:`${out}/L${l}_${s}s_${w}x${h}.png`});}
await k.close();})();
