// counts twitches: a man who turns back on himself within half a second, or changes stance and changes it back.
// node tools/jerk.mjs            the new movement
import {Battle} from '../src/sim.js';import {makeView,think,apart,isOcc} from '../src/men.js';
const b=new Battle(4242,'normal'),V=new Map(),S={rev:0,pose:0,sec:0,top:0,vtop:0,jump:0,vn:0,vsum:0,hid:0,vt:0,ov:0,ins:0,mt:0,mi:0};const dt=1/30;let acc=0,cost=0,fr=0;
for(let f=0;f<30*420&&!b.over;f++){acc+=dt;if(acc>=.1){acc-=.1;b.step(.1);b.ev.length=0;}
 const c={bl:[],inc:[],dig:()=>null};const t0=performance.now();
 for(const u of b.units){if(u.n<=0)continue;let v=V.get(u.id);if(!v)V.set(u.id,v=makeView(u));while(v.e.length>u.n)v.e.splice(Math.random()*v.e.length|0,1);think(u,v,b,dt,c);}
 apart(b.units.filter(u=>u.n>0&&u.T.veh).map(u=>V.get(u.id)),dt);
 cost+=performance.now()-t0;fr++;
 for(const u of b.units){if(u.n<=0)continue;const v=V.get(u.id);if(f%15===0&&f>300)for(const e of v.e){if(v.inf){S.mt++;if(isOcc(e.x,e.z))S.mi++;}else if(u.T.veh){S.vt++;if(isOcc(e.x,e.z))S.ins++;let c=0;for(const w of b.units)if(w.n>0&&w.T.veh)for(const o of V.get(w.id)?.e||[])if(o!==e&&Math.hypot(o.x-e.x,o.z-e.z)<5.5)c=1;S.ov+=c;}}for(const e of v.e){const q=e.q||(e.q={x:e.x,z:e.z,a:null,at:-9,s:e.st,st:-9});const dx=e.x-q.x,dz=e.z-q.z,d=Math.hypot(dx,dz);if(d>2){S.jump++;q.a=null;}else if(d>.012){const a=Math.atan2(dz,dx);if(v.inf)S.sec+=dt;if(q.a!==null){const w=Math.abs(Math.atan2(Math.sin(a-q.a),Math.cos(a-q.a)));if(w>2&&f*dt-q.at<.5&&v.inf)S.rev++;}q.a=a;q.at=f*dt;if(v.inf)S.top=Math.max(S.top,d/dt);else if(u.T.veh){S.vtop=Math.max(S.vtop,d/dt);S.vsum+=d/dt;S.vn++;}}
   if(v.inf){const r=e.st===3?1:0;if(r!==(q.r??r)){if(f*dt-(q.rt??-9)<.4)S.pose++;q.rt=f*dt;}q.r=r;}q.x=e.x;q.z=e.z;}}}
console.log('new: turn-backs per man per minute of running',(S.rev/S.sec*60).toFixed(2),'| run/stop flickers',(S.pose/S.sec*60).toFixed(2),'| jumps',S.jump,'| fastest man',S.top.toFixed(1),'m/s | vehicles top',S.vtop.toFixed(1),'average',(S.vsum/S.vn).toFixed(1),'m/s | cost',(cost/fr).toFixed(2),'ms a frame');
console.log('vehicles touching another',(S.ov/S.vt*100).toFixed(1)+'%','| inside a building',(S.ins/S.vt*100).toFixed(1)+'%','| men inside a building',(S.mi/S.mt*100).toFixed(1)+'%');
