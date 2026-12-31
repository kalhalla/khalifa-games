// The whole loop on a phone-sized screen, by pressing the real buttons
module.exports=async({open,snap})=>{
 const HASH=process.env.HASH;let p=await open(390,844,true);
 const tap=async q=>{await p.evaluate(q=>{const e=document.querySelector(q);if(!e)throw Error('missing '+q);if(e.disabled)throw Error('disabled '+q);e.click()},q)},go=async(q,n)=>{await tap(q);if(n)await snap(p,n)};
 await snap(p,'01-title');await go('#build','02-yard-empty');
 await go('[data-id=sentry]','03-plan');{const a=await p.evaluate(()=>game.view.screen(20,-30));await p.touchscreen.tap(a[0],a[1]);console.log('ghost moved to',await p.evaluate(()=>[game.G.plan.x,game.G.plan.y,game.G.plan.bad]))}await go('[data-p=yes]');await go('[data-p=no]');
 await go('[data-tab=units]');await go('[data-id=rook]','04-plan-unit');await go('[data-p=yes]');await go('[data-p=no]');
 await p.evaluate(()=>game.G.base.length).then(n=>console.log('pieces',n));
 await go('#menu');await go('[data-s=fill]','05-filled');
 // tap a piece on the field
 const at=await p.evaluate(()=>{const b=game.G.base.find(b=>b.k==='anvil');return game.view.screen(b.x,b.y,2)});await p.touchscreen.tap(at[0],at[1]);await snap(p,'06-picked');
 await go('[data-c=hold]','07-hold');await go('[data-c=move]');await go('[data-p=no]');console.log('after cancelled move',await p.evaluate(()=>game.G.base.length));
 await go('[data-n=send]');await p.fill('#who','Khal');await snap(p,'08-send');await go('[data-s=base]','09-share');
 const url=await p.evaluate(()=>game.G.out.url);console.log('base link',url.length,url);
 // the friend, with a clean browser
 const page=p.url();await p.close();p=await open(390,844,true,'#'+url.split('#')[1]);await snap(p,'10-friend');await go('[data-s=shut]','11-army-empty');await go('[data-n=fill]');await go('[data-id=rook] .x');await snap(p,'12-army');
 await go('[data-n=attack]','13-landed');await go('[data-n=all]','14-all');
 // the page's own clock, with a mix of orders, as a person would give them
 const run=(sec)=>p.evaluate(sec=>{const g=game,G=g.G,f=window.F0||(window.F0=g.foreman(G.s));let n=0;for(let i=0;i<sec*20&&G.mode==='play';i++){const o=f();if(o){G.sel=new Set(o.ids.filter((_,j)=>(j+n)%5||n%3));const q=n++%6,t=G.s.works.find(w=>w.alive&&w.team);g.issue(q===3?{c:'hit',id:t.id}:q===4?{c:'halt'}:q===5?{c:'free'}:{c:q===1?'go':'push',x:o.x+.37,y:o.y-.21})}g.loop(.05)}return[G.s.time,G.mode,G.ops.length]},sec);
 const mid=()=>p.evaluate(()=>{const s=game.G.s;let L=s.units.filter(u=>u.alive&&u.team===0);if(L.length)game.view.jump(L.reduce((a,u)=>a+u.x,0)/L.length+6,L.reduce((a,u)=>a+u.y,0)/L.length)});
 const at2=await p.evaluate(()=>game.view.screen(-50,4));await p.touchscreen.tap(at2[0],at2[1]);console.log('a tap on the ground gave',await p.evaluate(()=>JSON.stringify(game.G.ops.map(o=>[o.c,o.x,o.y,o.ids.length]))));
 console.log(await run(32));await mid();await snap(p,'15-fight');console.log('draw',await p.evaluate(()=>{const r=game.view.info;r.autoReset=false;r.reset();game.loop(.016);const o=[r.render.calls,r.render.triangles];r.autoReset=true;return o}));console.log(await run(300));
 await p.evaluate(()=>{for(let i=0;i<260&&document.querySelector('#sheet').hidden;i++)game.loop(.05)});await snap(p,'17-own-result');
 await go('[data-s=answer]');await go('#menu');await go('[data-s=fill]');await go('[data-n=send]');await p.fill('#who','Ramsey');await snap(p,'18-owed');await go('[data-s=both]','19-both');
 const u2=await p.evaluate(()=>game.G.out.url);console.log('result link',u2.length);
 await p.close();p=await open(390,844,true,'#'+u2.split('#')[1]);await snap(p,'20-result');await go('[data-s=replay]','21-replay');
 await p.evaluate(()=>{game.G.speed=4;for(let i=0;i<200;i++)game.loop(.05)});await snap(p,'22-replay-mid');
 await p.evaluate(()=>{game.G.speed=4;for(let i=0;i<1600&&document.querySelector('#sheet').hidden;i++)game.loop(.05)});await snap(p,'23-after');console.log('replay matched',await p.evaluate(()=>game.G.d.same));
 await go('[data-s=revenge]','24-revenge');console.log('draw',await p.evaluate(()=>JSON.stringify(game.view.info.render)));
 await p.close();p=await open(390,844,true,'#b=AAAA');await snap(p,'25-broken');await p.close();
 p=await open(1280,760,false);await snap(p,'30-wide-title');await go('#build');await go('#menu');await go('[data-s=fill]','31-wide-yard');
};
