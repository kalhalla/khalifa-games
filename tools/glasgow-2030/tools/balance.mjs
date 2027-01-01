// plays whole battles without graphics: node tools/balance.mjs [games] [skill] [idle|bot] [ticks between decisions]
import {Battle,OBJ} from '../src/sim.js';
const N=+process.argv[2]||8,sk=process.argv[3]||'normal',who=process.argv[4]||'bot';let w=0,T=0;
for(let s=1;s<=N;s++){const b=new Battle(s*7919,sk);let n=0;const t0=performance.now();
 while(!b.over){b.step(.1);b.ev.length=0;if(who==='bot'&&++n%(+process.argv[5]||20)===0)bot(b);}
 w+=b.over.win;T+=b.over.t;const l=b.lost;console.log(s,b.over.grade.padEnd(17),(b.over.t|0)+'s','held',b.over.held,'str',b.sA.toFixed(2),b.sB.toFixed(2),'uk',l.uk.men,l.uk.veh,'ru',l.ru.men,l.ru.veh,'bld',b.dmg.filter(x=>x>.45).length,(performance.now()-t0|0)+'ms');}
console.log(sk,who,'won',w,'of',N,'average',(T/N|0)+'s');
function bot(b){ // a fair but unimaginative commander: one or two decisions every two seconds
 const E=b.units.filter(u=>u.side&&u.n>0&&u.seen>b.t-4),A=b.units.filter(u=>!u.side&&u.n>0);
 if(E.length){const v=u=>E.reduce((s,e)=>s+(Math.hypot(e.x-u.x,e.z-u.z)<150?(e.T.veh?1.5:1):0),0)-A.reduce((s,e)=>s+(Math.hypot(e.x-u.x,e.z-u.z)<150?2:0),0);
  const c=[...E].sort((p,q)=>v(q)-v(p))[0];const ve=E.find(e=>e.T.veh);
  if(v(c)>0)for(const k of ['arty','gmlrs','mort'])if(b.cd[k]===0){b.call(k,c.x,c.z);break;}
  if(ve){if(b.cd.fpv===0)b.call('fpv',ve.x,ve.z);else if(b.cd.heli===0)b.call('heli',ve.x,ve.z);}}
 for(const o of b.obj){const e=E.filter(e=>Math.hypot(e.x-o.x,e.z-o.z)<600).length,a=A.filter(u=>!u.T.rear&&Math.hypot(u.x-o.x,u.z-o.z)<260||u.dest&&u.path.length&&Math.hypot(u.dest[0]-o.x,u.dest[1]-o.z)<200).length;
  if((e>a||o.own)&&!(a>3)){const r=A.filter(u=>!u.T.rear&&!u.path.length&&!u.tg&&u.st!=='broken'&&!b.obj.some(q=>q!==o&&Math.hypot(u.x-q.x,u.z-q.z)<200&&A.filter(z=>Math.hypot(z.x-q.x,z.z-q.z)<220).length<2)).sort((p,q)=>Math.hypot(p.x-o.x,p.z-o.z)-Math.hypot(q.x-o.x,q.z-o.z))[0];if(r){b.order([r],o.x,o.z,'move');break;}}}
 for(const u of A)if(u.st==='hold'&&!u.T.veh&&!u.path.length&&b.t-u.ordT>8)b.dig([u]);
}
