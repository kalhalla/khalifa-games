module.exports=async({open,snap})=>{
 let p=await open(1280,760,false);await p.evaluate(()=>game.start(1,1));await snap(p,'20-map');await p.close();
 p=await open(390,844,true);
 await p.evaluate(()=>{game.start(0,1);const g=game;const me=g.mkAI(0,1);me.next=1e9;g.G.ai.push(me);window.go=(want,max)=>{const s=g.G.s,t0=s.time;while(s.time-t0<max&&!s.over){g.step(s);for(const a of g.G.ai)a.think(s,.05);s.side[0].wits=2;s.side[0].reserve=false;const e=s.events.find(e=>e.type==='bark'&&(!want||e.text.includes(want)));g.view.hear(s.events,s.time);g.hear(s.events);s.events.length=0;if(e){const u=s.byId.get(e.id);g.view.jump(u.x+6,u.y,95);return[e.text,s.time|0]}}return null}});
 let i=0;for(const w of ['Scouting','ore field','Walking','Moving to help','repairs','mending','Weak spot','Badger under']){const r=await p.evaluate(w=>go(w,260),w);console.log(w,JSON.stringify(r));if(r){await p.evaluate(()=>{for(let i=0;i<12;i++)game.loop(.05)});await snap(p,'21-bark-'+(i++))}}
 console.log(await p.evaluate(()=>{const s=game.G.s;return s.time/60+' min, tri '+game.view.info.render.triangles+' calls '+game.view.info.render.calls}));
 // the hold button both ways
 console.log(await p.evaluate(()=>{const s=game.G.s,ids=s.units.filter(u=>u.alive&&!u.team&&!u.K.haul).map(u=>u.id);game.choose(ids);const b=()=>document.querySelector('[data-c=halt]');b().click();const a=ids.every(i=>s.byId.get(i).hold);b().click();return 'hold '+a+' then free '+ids.every(i=>!s.byId.get(i).hold)}));await snap(p,'22-squad');
 await p.evaluate(()=>document.querySelector('#menu').click());await snap(p,'23-menu');await p.evaluate(()=>document.querySelector('[data-s=wits]').click());console.log('wits after toggle',await p.evaluate(()=>game.G.s.side[0].wits));await p.evaluate(()=>document.querySelector('[data-s=wits]').click());await p.evaluate(()=>document.querySelector('[data-s=how]').click());await snap(p,'24-how');
};
