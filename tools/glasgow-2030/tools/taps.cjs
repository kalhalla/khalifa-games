// plays with real touches on a phone-size screen: choose, move, dig in, call fire, pause, finish
// SH=645 node tools/shoot.cjs shots tools/taps.cjs   the same on a short screen (Khal's phone inside an app, from the play log)
module.exports=async({open,snap})=>{const SH=+process.env.SH||844,my=SH/2,p=await open(390,SH,true),ok=(n,v)=>console.log(v?'pass':'FAIL',n);
 await p.tap('[data-s=easy]');await p.tap('#go');await p.waitForTimeout(6000);
 const ev=f=>p.evaluate(f);await ev(()=>{__g.C.d=__g.C.td=900;const u=__g.B.units.find(u=>u.c==='A Sqn'&&u.b==='RTR');__g.C.x=__g.C.tx=u.x;__g.C.z=__g.C.tz=u.z;window.U1=u;});await p.waitForTimeout(3000);
 const at=()=>ev(()=>{const v=new (__g.cam.position.constructor)(U1.x,0,U1.z);return 0;});
 // the counter is near the middle of the screen
 let hit=false;for(const y of [0,-12,-22,-32,-42,8,18].map(d=>my+d))if(!hit){await p.touchscreen.tap(195,y);await p.waitForTimeout(900);hit=await ev(()=>__g.sel.includes(U1));}ok('tap picks the squadron',hit);
 await p.touchscreen.tap(120,my-92);await p.waitForTimeout(900);ok('tap on the ground sends it',await ev(()=>U1.path.length>0&&U1.st==='move'));await snap(p,'t1',{w:500});
 await p.tap('[data-o=dig]');ok('dig in',await ev(()=>U1.st==='dig'));await p.tap('[data-o=assault]');await p.touchscreen.tap(260,my-92);await p.waitForTimeout(600);ok('assault order',await ev(()=>U1.ord==='assault'));
 await p.tap('#bb');ok('battalion picks both squadrons',await ev(()=>__g.sel.length===2));await p.tap('[data-o=back]');ok('fall back',await ev(()=>U1.ord==='back'));
 await p.tap('#sup button[data-k=arty]');await p.waitForTimeout(300);await snap(p,'t2',{w:500});await p.touchscreen.tap(200,my-72);await p.waitForTimeout(400);ok('guns fire where tapped',await ev(()=>__g.B.cd.arty>0&&__g.B.shots.length>5));
 const c0=await ev(()=>__g.C.tx);await p.touchscreen.tap(300,my-60);await p.tap('#mini',{position:{x:100,y:80}});await p.waitForTimeout(400);ok('map jump',await ev(()=>__g.C.tx)!==c0);
 await p.tap('#pz');const t=await ev(()=>__g.B.t);await p.waitForTimeout(1200);ok('pause stops the clock',await ev(()=>__g.B.t)===t);await snap(p,'t3',{w:400});await p.tap('#resume');
 await ev(()=>{__g.B.t=838;});await p.waitForTimeout(6000);ok('battle ends at dusk',await ev(()=>!document.querySelector('#over').hidden));await snap(p,'t4',{w:800});
 await p.tap('#again');await p.waitForTimeout(2500);ok('fight again',await ev(()=>__g.B.t<20&&!__g.B.over));
 await ev(()=>{__g.step(400);__g.sel=[]});
 let a=null;for(let i=0;i<40&&a!=='in';i++){await p.waitForTimeout(1500);a=await ev(()=>__g.AU.ph);}ok('camera pushes in by itself',a==='in'&&await ev(()=>__g.C.td<420));
 await p.touchscreen.tap(60,my+40);await p.waitForTimeout(300);const z0=await ev(()=>[__g.AU.ph,__g.C.tx]);await p.waitForTimeout(1500);ok('a touch takes the camera back',z0[0]===''&&await ev(()=>__g.C.tx)===z0[1]);
 await p.tap('#au');ok('camera button turns it off',await ev(()=>!__g.AU.on));await p.tap('#au');
 const l=await open(844,390,true);await l.tap('#go');await snap(l,'t5',{w:5000});}
