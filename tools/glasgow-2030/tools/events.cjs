// the play events, run through the counter script that worker.js adds to the live page: node tools/shoot.cjs shots tools/events.cjs
const fs=require('fs'),path=require('path');
module.exports=async({open})=>{const src=fs.readFileSync(path.join(__dirname,'../../../worker.js'),'utf8'),js=src.match(/<script data-kg-p>([\s\S]*?)<\/script>/)[1].replace(/\\\\/g,'\\').replace('||navigator.webdriver','');
 const p=await open(390,844,true),ok=(n,v,x)=>console.log(v?'pass':'FAIL',n,x||'');
 await p.evaluate(()=>{window.SENT=[];navigator.sendBeacon=(u,b)=>{SENT.push(JSON.parse(b));return true;};});await p.evaluate(js);
 const clean=()=>p.evaluate(()=>SENT.filter(e=>e.ev==='ev').map(e=>e.x.replace(/[^A-Za-z0-9_.:-]/g,'').slice(0,50)));
 for(const [s,n] of [['easy',0],['normal',1],['hard',2]]){await p.tap(`[data-s=${s}]`);await p.tap('#go');await p.waitForTimeout(1200);
  await p.evaluate(()=>{SENT.at(-1);__g.B.end(Math.random()<.5?1:0,'Test.');});await p.waitForTimeout(700);const w=await p.evaluate(()=>__g.B.over);const a=await clean();
  ok('start says '+s,a[n*2]==='glasgow_start:'+s,a[n*2]);ok('end says '+s,a[n*2+1]===`glasgow_end:${s}-${w.win?'win':'loss'}-${w.held}-${w.t|0}`,a[n*2+1]);await p.tap('#back');await p.waitForTimeout(300);}
 await p.tap('#go');await p.waitForTimeout(1500);await p.tap('#sup button[data-k=recon]');await p.touchscreen.tap(195,400);await p.waitForTimeout(300);ok('support call',(await clean()).at(-1)==='glasgow_call:recon',(await clean()).at(-1));}
