// node probe.js out.json : everything that needs no drawing
const {open}=require('./lib.js'),fs=require('fs');const URL=process.env.URL,out=process.argv[2];
(async()=>{const J={url:URL,when:new Date().toISOString(),err:[]},save=()=>fs.writeFileSync(out,JSON.stringify(J,null,1)),T0=Date.now();const {b,p,errs,load}=await open(URL);p.setDefaultTimeout(0);J.load=load;const src=fs.readFileSync(__dirname+'/inpage.js','utf8');await p.evaluate(src);
 const step=async(n,f)=>{const t=Date.now();try{J[n]=await f();}catch(e){J[n]=null;J.err.push(n+' failed: '+e.message.slice(0,400));}console.log(n,((Date.now()-t)/1000).toFixed(1)+' s');J.page=errs;save();},ev=(f,x)=>p.evaluate(f,x);
 await ev(()=>{window.__S0=__R.stamp();});
 await step('flood',()=>ev(()=>__R.flood()));await step('channels',()=>ev(()=>__R.channels()));
 await step('robot',async()=>{await ev(()=>__R.robotInit());for(let i=0;i<200;i++){const r=await ev(()=>__R.robot(40));if(i%10===0)console.log('  robot',JSON.stringify(r));if(r.done||r.t>9000)break;}return ev(()=>__R.robotReport());});
 await step('ram',()=>ev(()=>__R.ram()));
 await step('folk',async()=>{const sh=await ev(()=>__R.shader()),{V,unseen}=await ev(()=>__R.views());for(const v of V)await ev(([v,sh])=>__R.watch(v[0],v[1],60,sh),[v,sh]);const r=await ev(sh=>__R.folkReport(sh),sh);return {...r,shader:sh,views:V.length,unseen:unseen.length};});
 await step('talk',()=>ev(()=>__R.talk(20)));
 await step('wild',async()=>{const PL=require('./places.js').wild;const o=[];for(const q of PL){const r=await ev(q=>__R.wildWatch([q],60),q);if(!r)return null;o.push(r[0]);}return {views:o,...await ev(()=>__R.wildReport())};});
 await step('draw',()=>ev(()=>__R.draw(window.__S0)));await step('honest',()=>ev(()=>__R.honest()));await step('bodies',()=>ev(()=>__R.bodies()));await step('airbumps',()=>ev(()=>__R.bumpCheck()));await step('ground',()=>ev(()=>__R.ground()));
 J.secs=Math.round((Date.now()-T0)/1000);save();await b.close();
 // the river gate shut, and a real thumb on the glass
 {const {b,p,errs}=await open(URL,{quest:0});await p.evaluate(src);await step('gateShut',()=>p.evaluate(()=>__R.closed()));J.page2=errs;await b.close();}
 {const {b,p,errs}=await open(URL,{plain:1,live:1,w:300,h:480});await step('thumb',async()=>{const st=()=>p.evaluate(()=>[__ip.sk.x,__ip.sk.z,__ip.sk.speed].map(v=>+v.toFixed(2)));const a=await st();J.under=await p.evaluate(()=>{const e=document.elementFromPoint(150,170);return e.id||e.tagName;});await p.mouse.move(150,170);await p.mouse.down();await p.waitForTimeout(9000);const m=await st();await p.mouse.up();await p.waitForTimeout(500);await p.mouse.move(150,430);await p.mouse.down();await p.waitForTimeout(120);await p.mouse.up();await p.waitForTimeout(6000);const e=await st();return {before:a,held:m,after:e,north:m[1]<a[1]-.5};});J.page3=errs;await b.close();}
 save();console.log('probe done',J.secs);})();
