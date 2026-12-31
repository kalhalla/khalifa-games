module.exports=async({open,snap})=>{
 let p=await open(390,844,true);
 // a fight nobody is directing: both sides placed, only told to be there
 const set=(mix,foe,x,d)=>p.evaluate(([mix,foe,x,d])=>{game.start(0,1);const g=game,s=g.G.s;g.G.ai=[];s.fogOn=false;g.view.settle();const put=(t,m,cx)=>{let i=0;const ids=[];for(const k in m)for(let j=0;j<m[k];j++,i++)ids.push(RT.spawn(s,t,k,cx+(t?1:-1)*(i%4)*4,-20+((i*9)%40)).id);return ids};put(0,mix,x-20);const e=put(1,foe,x+26);s.side[1].wits=2;g.order(s,e,'push',x-14,0);g.view.jump(x,0,d)},[mix,foe,x,d]);
 const run=async(sec)=>p.evaluate(sec=>{for(let i=0;i<sec*20;i++){game.step(game.G.s);game.view.hear(game.G.s.events,game.G.s.time);game.hear(game.G.s.events);game.G.s.events.length=0}},sec);
 await set({marine:9,rook:3,kestrel:1,mule:1},{marine:9,rook:3,jackal:2},-60,70);
 for(const [i,t] of [[1,3],[2,2],[3,2.5],[4,3]]){await run(t);await snap(p,'10-fight-'+i)}
 await p.evaluate(()=>{const s=game.G.s;console.log(1);window.J=s.units.filter(u=>u.alive&&u.team===0).map(u=>[u.kind,u.job?.k||u.order,u.cov,u.low?1:0,u.hp/u.max|0])});
 // slug
 await p.evaluate(()=>{const s=game.G.s;const u=s.units.find(u=>u.alive&&u.team===0&&u.K.squad)||s.units[0];s.slugs.push({x:u.x,y:u.y,t:0,T:3.4,team:1})});await run(1.6);await snap(p,'11-slug');await run(1.3);await snap(p,'12-slug');
};
