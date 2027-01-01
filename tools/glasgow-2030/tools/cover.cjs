// pictures for the page: title.png and square.png come from these
module.exports=async({open,snap})=>{const q=await open(1200,630);await q.evaluate(()=>{__g.begin();document.querySelectorAll('.hud,#ov').forEach(e=>e.style.display='none');
  const B=__g.B;B.over=null;__g.step(750);const e=B.units.filter(u=>u.side&&u.n>0&&u.T.veh&&u.seen>B.t-5)[0]||B.units.find(u=>u.side&&u.n>0);window.E=e;B.cd.heli=0;B.call('heli',e.x,e.z);
  for(let i=0;i<700&&!(B.helis.find(h=>!h.side)||{}).fire;i++)__g.step(1);
  const R=H=>{const h=[...__g.tr.heli.values()][0];if(!h)return;const a=Math.atan2(E.x-h.x,-(E.z-h.z)),f=[Math.sin(a),-Math.cos(a)],r=[-f[1],f[0]],[b,s,u,l]=window.K;__g.C.x=__g.C.tx=h.x+f[0]*170;__g.C.z=__g.C.tz=h.z+f[1]*170;__g.C.d=__g.C.td=330;__g.C.fix={p:[h.x-f[0]*b+r[0]*s,h.y+u,h.z-f[1]*b+r[1]*s],l:[h.x+f[0]*120+r[0]*l,h.y-34,h.z+f[1]*120+r[1]*l]};};window.K=[62,20,14,10];window.fol=setInterval(R,15);});
 for(const [n,k] of [['c1',[40,-15,9,-6]],['c2',[46,-20,12,10]]]){await q.evaluate(k=>{window.K=k;const e=E;for(let i=0;i<5;i++)__g.B.blast(e.x+(Math.random()-.5)*90,e.z+(Math.random()-.5)*90,34,.2,.05,0,'he');},k);await snap(q,n,{w:3500});}}
