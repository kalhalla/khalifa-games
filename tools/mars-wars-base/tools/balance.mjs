// node tools/balance.mjs [seeds]   every ready-made army against every ready-made base
import R,{fight} from './war.mjs';
const N=+process.argv[2]||3,extra=[['Rooks',{rook:12}],['Marines',{marine:30}],['Harps',{harp:5,rook:5}],['Petrels',{petrel:10}],['Goliaths',{goliath:2,marine:7}],['Mantises',{mantis:11}],['Jackals',{jackal:20}],['Kestrels',{kestrel:7,marine:3}]];
for(const b of R.READY)if(R.badBase(b.base)){const s=R.blank(),d=[];for(const q of b.base){const w=R.canBase(s,d,q.k,q.x,q.y,q.rot);w&&console.log(b.name,q.k,q.x,q.y,w);d.push(q)}console.log(b.name,'cost',R.baseCost(b.base))}
let W=0,T=0;for(const a of [...R.ARMIES.map(a=>[a.name,a.army]),...extra]){let row=a[0].padEnd(10)+String(R.armyCost(a[1])).padStart(5);
 for(const b of R.READY){let w=0,k='';for(let i=0;i<N;i++){const {res}=fight(b.base,a[1],1000+i*77);w+=1-res.win;k+=' '+(res.win?res.why[0]+res.key+'%':Math.round(res.tick/20)+'s')}W+=w;T+=N;row+=' | '+b.name+' '+w+'/'+N+k}console.log(row)}
console.log('attacker won',(100*W/T).toFixed(0)+'%')
