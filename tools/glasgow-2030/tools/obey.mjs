// how often a player's order gets carried out, in the thick of it: node tools/obey.mjs [easy|normal|hard]
import {Battle} from '../src/sim.js';
const S={};const add=(k,w)=>{S[k]??={};S[k][w]=(S[k][w]||0)+1;};const early={};
for(let s=1;s<=30;s++){const b=new Battle(s*7919,process.argv[2]||'normal');let P=new Map(),n=0;
 while(!b.over){b.step(.1);b.ev.length=0;n++;
  for(const [u,p] of P){const cl=(p.how==='assault'?'assault ':'move ')+(u.T.veh?'veh':'inf')+(p.con?' contact':' quiet');const d=Math.hypot(u.x-p.x,u.z-p.z);let r=null;
   if(u.n<=0)r='destroyed';else if(u.st==='broken')r='broke';else if(d<45)r='arrived';else if(u.why&&u.path.length&&!p.w){p.w=u.why.replace(/(supporting|helping).*/,'$1');early[cl+': '+p.w]=(early[cl+': '+p.w]||0)+1;p.wt=b.t-p.t;}
   if(!r&&!u.path.length&&!u.why&&d>=45)r='stopped short';
   if(!r&&b.t-p.t>75)r=p.w?'own idea, not there after 75s':u.mv?'still going':'held by contact';if(r){add(cl,r+(r==='arrived'&&p.w?' (after own idea)':''));P.delete(u);}}
  if(n%40===0){const A=b.units.filter(u=>!u.side&&u.n>0&&!u.T.rear&&u.st!=='broken'&&!P.has(u)&&b.t-u.ordT>25);if(A.length){const u=A[b.R()*A.length|0],a=b.R()*6.28,r=150+b.R()*200,how=b.R()<.3?'assault':'move',con=!!u.tg||b.t-u.hit<3;b.order([u],u.x+Math.cos(a)*r,u.z+Math.sin(a)*r,how);if(u.path.length)P.set(u,{x:u.dest[0],z:u.dest[1],t:b.t,how,con});else add('no path','x');}}}}
for(const k in S){const t=Object.values(S[k]).reduce((a,b)=>a+b,0);console.log(k,t,Object.entries(S[k]).sort((a,b)=>b[1]-a[1]).map(([w,n])=>w+' '+(n/t*100|0)+'%').join(', '));}console.log(early);
