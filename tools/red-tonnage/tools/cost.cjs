module.exports=async({open,snap})=>{
 let p=await open(1280,760,false);await p.evaluate(()=>{game.start(0,1);game.choose(game.G.s.units.filter(u=>!u.team&&u.K.range).map(u=>u.id))});await p.evaluate(()=>{for(let i=0;i<8;i++)game.loop(.016)});await p.screenshot({path:''+(process.argv[2])+'/30-desk.png'});await p.close();
 p=await open(390,844,true);
 console.log(await p.evaluate(()=>{game.start(0,1);const g=game,s=g.G.s;s.fogOn=false;const me=g.mkAI(0,1);g.G.ai.push(me);for(let i=0;i<20*300;i++){g.step(s);for(const a of g.G.ai)a.think(s,.05);s.events.length=0}
  const out=[];for(const [n,d] of [['base close',110],['base far',230]]){const h=s.P.hq[0];g.view.jump(h[0]+30,h[1],d);for(let i=0;i<4;i++)g.loop(.016);const I=g.view.renderer.info;I.autoReset=false;I.reset();g.loop(.016);out.push(n+': '+I.render.calls+' calls '+(I.render.triangles/1e3|0)+'k tris');I.autoReset=true}
  let t=performance.now();for(let i=0;i<400;i++){g.step(s);s.events.length=0}out.push('sim step '+((performance.now()-t)/400).toFixed(2)+'ms, units '+s.units.filter(u=>u.alive).length);
  t=performance.now();g.view.setMatch(s);out.push('build field '+(performance.now()-t|0)+'ms');return out.join('\n')}));
};
