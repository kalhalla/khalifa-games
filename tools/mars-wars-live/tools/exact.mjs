// node tools/exact.mjs ; bun tools/exact.mjs     whole matches given by made-up orders must print the same on Chrome's engine (Node) and Safari's (Bun)
import R from './live.mjs';const {makeLive,carry,step,late,mark32,putIds,getIds,tenth}=R;
for(let g=0;g<6;g++){const s=makeLive({map:g%3,seed:g*7919+5});let r=g+11,big=0,peak=0,shots=0;const R0=()=>(r=(r*16807)%2147483647)/2147483647,pickOne=a=>a[Math.floor(R0()*a.length)];const marks=[];
 while(!s.over&&s.tick<20*900){
  if(s.tick%9===0)for(const t of [0,1]){const D=t?-1:1,S=s.side[t],hq=s.P.hq[t],own=s.units.filter(u=>u.alive&&u.team===t),w=s.works.filter(w=>w.alive&&w.team===t);let c=null;const k=R0();
   if(k<.3){const have=x=>S.count[x]||0,want=!have('smelter')?'smelter':S.make-S.draw<25?'solar':!have('muster')?'muster':!have('foundry')?'foundry':have('smelter')<3?'smelter':pickOne(['sentry','quill','gantry','reactor','array','link']);
     const o=want==='smelter'?pickOne(s.P.ore):pickOne(w.map(w=>[w.x,w.y,20])),a=R0()*6.28;c=['p',want,tenth(o[0]+R.XMcos(a)*o[2]*1.3),tenth(o[1]+R.XMsin(a)*o[2]*1.3),pickOne([0,90,180,270])]}
   else if(k<.65)c=['t',pickOne(['marine','rook','jackal','mantis','kestrel','harp','petrel','anvil','mule','goliath','badger'])];
   else if(k<.9){const L=own.filter(u=>!u.K.haul&&R0()<.8).map(u=>u.id);if(L.length>4||R0()<.1){const e=pickOne(s.works.filter(w=>w.alive&&w.team!==t));c=R0()<.35&&e?['o','hit',0,0,e.id,putIds(L)]:['o',R0()<.2?'go':'push',tenth((R0()*330-160)*D),tenth(R0()*200-100),0,putIds(L)]}}
   else c=pickOne([['h',putIds(own.slice(0,4).map(u=>u.id))],['f',putIds(own.map(u=>u.id))],['w'],['x',w[0]?.id],['k',tenth(-hq[0]),tenth(R0()*40)],['s',pickOne(w)?.id],['r',pickOne(w)?.id,tenth(hq[0]*.7),10],['c','rook'],['o','push','x',1,0,'zz'],['p','keystone',0,0,0],{bad:1},['t','__proto__']]);
   if(c){c=JSON.parse(JSON.stringify(c));if(c[0]!=='w'||R0()<.2)carry(s,t,c)}}
  step(s);late(s);peak=Math.max(peak,s.units.filter(u=>u.alive).length);shots+=s.events.filter(e=>e.type==='fire').length;s.events.length=0;if(s.tick%1200===0)marks.push(mark32(s).toString(36))}
 console.log(g,'winner',s.over?.win,'ticks',s.tick,'most units',peak,'shots',shots,'buildings',s.works.length,mark32(s),marks.join(' '))}
let ok=0;for(let i=0;i<500;i++){const L=[...new Set(Array.from({length:i%90+1},()=>Math.floor(Math.random()*(i%2?300:9000))+1))].sort((a,b)=>a-b);ok+=String(getIds(putIds(L)))===String(L)}console.log('unit lists survive the trip:',ok,'of 500');
