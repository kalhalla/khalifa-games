// node tools/clash.mjs   equal armies meet mid-field, one thinking and one not. Quick check on tactics alone.
import R from './sim.mjs';
const mixes={marines:{marine:18},mixed:{rook:4,marine:9,kestrel:2,jackal:2},heavy:{anvil:2,rook:4,harp:2,mantis:2}};
for(const [n,mix] of Object.entries(mixes)){let win=[0,0,0],left=[0,0];for(let g=0;g<24;g++){const map=g%3,dumb=g%2,s=R.createMatch({map,seed:g*31+7,fog:true});for(const S of s.side)S.wits=S.i===dumb?0:1;const ids=[[],[]];
  for(const t of [0,1]){let i=0;for(const k in mix)for(let j=0;j<mix[k];j++,i++){const [x,y]=R.free(s,(t?1:-1)*(46+(i%4)*5),-14+((i*7)%30),R.UNITS[k].r);ids[t].push(R.spawn(s,t,k,x,y).id)}R.order(s,ids[t],'push',t?-30:30,0)}
  while(s.time<150){R.step(s);s.events.length=0}
  const hp=[0,1].map(t=>ids[t].reduce((a,i)=>{const u=s.byId.get(i);return a+(u?.alive?u.hp*(u.K.cost/(u.K.squad||1))/u.max:0)},0)),sm=hp[1-dumb],du=hp[dumb];left[0]+=sm;left[1]+=du;win[sm>du*1.1?0:du>sm*1.1?1:2]++}
 console.log(n.padEnd(8),`thinking won ${win[0]}, not thinking won ${win[1]}, even ${win[2]} | value left ${left.map(v=>(v/24).toFixed(0)).join(' v ')}`)}
