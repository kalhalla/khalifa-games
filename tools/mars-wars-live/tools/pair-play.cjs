module.exports=async({open,click,snap,state,wait,cut,st})=>{const RQ='relay=ws://localhost:8787/room/';
 const h=await open('?'+RQ);await snap(h,'01-title');await click(h,'#start');await h.fill('#who','Khal');await wait(800);await snap(h,'02-invite');
 const code=await h.evaluate(()=>game.NET.code),f=await open(`?join=${code}&${RQ}`);await wait(1500);await snap(f,'03-join');await f.fill('#who','Ramsey');await click(f,'[data-s=join]');await wait(1800);await snap(h,'04-here');await snap(f,'05-in');
 await click(h,'[data-s=go]');await f.waitForFunction(()=>game.G.mode==='play');await wait(9000);console.log('started',await state(h),await state(f));
 // both press real buttons
 for(const p of [h,f]){await click(p,'.card[data-id=smelter]');await wait(300);await click(p,'[data-p=yes]');}
 await wait(4000);await snap(h,'06-host');await snap(f,'07-friend');console.log('smelters',await state(h),await state(f));
 // same places on both screens?
 const pos=p=>p.evaluate(()=>game.G.s.works.map(w=>[w.team,w.kind,w.x,w.y].join()).join(' '));console.log('same buildings:',await pos(h)===await pos(f));
 await click(f,'#all');const c=await f.evaluate(()=>{const u=game.G.s.units.find(u=>u.team===1&&u.kind==='jackal');return game.view.screen(u.x-30,u.y)});await f.touchscreen.tap(c[0],c[1]);await wait(1500);
 console.log('friend tapped 30 m ahead, jackal order:',await h.evaluate(()=>{const u=game.G.s.units.find(u=>u.team===1&&u.kind==='jackal');return[u.order,Math.round(u.x),Math.round(u.gx),Math.round(u.gy)]}));
 cut();await wait(200);await snap(h,'08-cut');await wait(6000);console.log('after a dropped line',await state(h),await state(f));
 // friend reloads the page in the middle
 await f.reload();await f.waitForFunction('window.ready',null,{timeout:180000});await f.evaluate(()=>{window.F0=game.view.frame});await snap(f,'09-back');await f.waitForFunction(()=>game.NET.L&&!game.NET.back,null,{timeout:120000});await wait(3000);console.log('after a reload',await state(h),await state(f));
 // a fake hand on each phone: lots of orders of every kind for a while
 const busy=p=>p.evaluate(()=>{const g=game,me=g.ME,D=me?-1:1;let n=0;window.BUSY=setInterval(()=>{const s=g.G.s,S=s.side[me],R=Math.random,mineU=s.units.filter(u=>u.alive&&u.team===me&&!u.K.haul),k=n++%12;
  if(k===0||k===6){const w=['solar','muster','foundry','smelter','sentry','quill','gantry'][n/6%7|0];g.startPlan(w);g.doPlan();if(g.G.plan)document.querySelector('[data-p=no]').click()}
  else if(k<4){g.tab('meks');g.press(['marine','rook','jackal','mantis'][R()*4|0])}
  else if(k===5){document.querySelector('#squad [data-c=halt]')?.click()}
  else if(mineU.length){g.choose(mineU.filter(()=>R()<.7).map(u=>u.id));g.command((R()*160-20)*D,R()*160-80,R()<.3)}},160)});
 await busy(h);await busy(f);const T=+process.env.SECS||60;for(let i=0;i<T/20;i++){await wait(20000);if(i===1){cut();console.log('line cut')}console.log(await state(h),await state(f))}
 for(const p of [h,f]){await p.evaluate(()=>clearInterval(BUSY))}await wait(1500);await snap(h,'14-busy-host');await snap(f,'15-busy-friend');console.log('marks',await h.evaluate(()=>JSON.stringify(game.NET.L.marks)),await f.evaluate(()=>JSON.stringify(game.NET.L.marks)));
 await click(f,'#menu');await snap(f,'10-menu');await click(f,'[data-s=quit]');await click(f,'[data-s=quit]');await h.waitForFunction(()=>game.NET.over&&document.querySelector('[data-s=again]'),null,{timeout:120000});await f.waitForFunction(()=>game.NET.over&&document.querySelector('[data-s=again]'),null,{timeout:120000});await snap(h,'11-won');await snap(f,'12-lost');
 await click(f,'[data-s=again]');await wait(2000);await snap(h,'13-asked');await click(h,'[data-s=again]');await f.waitForFunction(()=>game.G.mode==='play',null,{timeout:30000});await wait(6000);console.log('rematch',await state(h),await state(f));
 await click(h,'#menu');await click(h,'[data-s=quit]');
};
