// node tools/exact.mjs ; bun tools/exact.mjs     the two print the same lines if a battle repeats exactly on both engines
// (Node is Chrome's engine, Bun is Safari's). Also checks the maths, and that a link brings back the same battle.
import R,{fight,replay} from './war.mjs';
let worst=0;for(let i=0;i<2e5;i++){const x=(i-1e5)*.013,y=Math.cos(i)*50,z=Math.sin(i*1.7)*50;worst=Math.max(worst,Math.abs(R.XM.sin(x)-Math.sin(x)),Math.abs(R.XM.cos(x)-Math.cos(x)),Math.abs(R.XM.atan2(y,z)-Math.atan2(y,z)))}
console.error(typeof Bun==='undefined'?'Node':'Bun','largest maths error',worst.toExponential(1));
for(const b of R.READY)for(const a of R.ARMIES)for(const seed of [5,777]){
 const {s,ops,res}=fight(b.base,a.army,seed),d={by:'Khal',from:'Ramsey',base:b.base,army:a.army,seed,go:1,ops,res,landed:s.landed,mine:R.READY[1].base},h=R.packResult(d),L=R.readLink(h),again=replay(L);
 console.log(b.name,a.name,seed,JSON.stringify(res),'replay from link',JSON.stringify(again)===JSON.stringify(res)?'same':'DIFFERENT '+JSON.stringify(again),'link',h.length)}

// the same with random orders of every kind, given to random groups
const wild=seed=>s=>{let r=seed,n=0;const R0=()=>(r=(r*16807)%2147483647)/2147483647;return()=>{if(s.tick%23)return null;const c=['push','push','push','go','hit','halt','free','wits'][Math.floor(R0()*8)],ids=s.landed.filter(()=>R0()<.6),w=s.works.filter(w=>w.alive&&w.team),o={c,ids};if(c==='wits'&&R0()<.7)return null;if(c==='hit')o.id=w[Math.floor(R0()*w.length)].id;else if(c==='push'||c==='go'){o.x=Math.round(R0()*150-50);o.y=Math.round(R0()*110-55)}return o}};
let same=0,long=0;for(let i=0;i<24;i++){const b=R.READY[i%3],a=R.ARMIES[(i>>1)%3],{s,ops,res}=fight(b.base,a.army,i*991+3,wild(i+1)),h=R.packResult({by:'A',from:'B',base:b.base,army:a.army,seed:i*991+3,go:1,ops,res,landed:s.landed,mine:R.READY[0].base}),L=R.readLink(h);const q=L.bad?L:replay(L);same+=JSON.stringify(q)===JSON.stringify(res);long=Math.max(long,h.length);console.log('wild',i,JSON.stringify(res),ops.length)}console.log('wild replays the same:',same,'of 24, longest link',long);
// links that must be refused
const good=R.packBase({by:'A',base:R.READY[0].base}),bad=['b=','b=AAAA',good.slice(0,-3),good.slice(0,12)+'Q'+good.slice(13),R.packBase({by:'A',base:[...R.READY[0].base,...R.READY[1].base]})];console.log('bad links refused:',bad.filter(b=>R.readLink(b)?.bad).length,'of',bad.length,'| good one read:',!!R.readLink(good).base);
