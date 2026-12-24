// The cliffs you see must be the cliffs the rules know: anywhere a unit can stand has to be close to flat ground.
import assert from 'node:assert/strict'
import * as T from 'three'
import {MESAS,LAYOUTS,F,BASES,useLayout} from '../src/duel/sim.mjs'
import {buildTerrain,groundAt,base} from '../src/duel/terrain.mjs'
LAYOUTS.forEach((L,k)=>{useLayout(k);buildTerrain(new T.MeshBasicMaterial(),L.place);let all=0,high=0,worst=0,inside=0,low=0
 for(let x=-140;x<=140;x+=1)for(let y=-78;y<=78;y+=1){const d=Math.min(...MESAS.map(([a,b,r])=>Math.hypot(x-a,y-b)-r)),h=groundAt(-y,-x)-base(-y,-x)
  if(d>1.7){all++;if(h>2.2)high++;worst=Math.max(worst,h)}
  const c=Math.min(...MESAS.filter(m=>m[3]===0).map(([a,b,r])=>Math.hypot(x-a,y-b)-r));if(c<-3.5){inside++;if(h<2.5)low++}}
 console.log(L.name,'standing ground that is on a wall',(100*high/all).toFixed(1)+'%, worst',worst.toFixed(1)+' m; rock drawn too low',(100*low/inside).toFixed(1)+'%')
 if(!process.argv[2]){assert.ok(high/all<.012);assert.ok(low/inside<.04)}})
console.log('ok the cliffs drawn match the cliffs in the rules')
// The plan of each place: nothing overlaps, no gap a tank would jam in, the landing side and the beacon are clear.
// Under 3 m two structures are one compound; 3 to 8 m is a trap unless both stand against the same neighbour, which makes it a pocket.
LAYOUTS.forEach(L=>{const M=L.mesas,id=(m,i)=>m[4]>=0?m[4]:-1-i,gaps=new Map(),near=new Map()
 M.forEach((a,i)=>M.forEach((b,j)=>{const p=id(a,i),q=id(b,j);if(j<=i||p===q)return;const g=Math.hypot(a[0]-b[0],a[1]-b[1])-a[2]-b[2],k=p+','+q;if(g<(gaps.get(k)??99))gaps.set(k,g)}))
 const link=(p,q)=>{if(!near.has(p))near.set(p,new Set());near.get(p).add(q)};for(const [k,g] of gaps)if(g<3){const [p,q]=k.split(',').map(Number);link(p,q);link(q,p)}
 const name=p=>p<0?'rock':L.place.build[p].join(' ');for(const [k,g] of gaps){const [p,q]=k.split(',').map(Number);if(p<0&&q<0)continue;assert.ok(g>.8,L.name+': '+name(p)+' overlaps '+name(q));if(g>=3&&g<8)assert.ok([...near.get(p)||[]].some(n=>near.get(q)?.has(n)),L.name+': a trap of '+g.toFixed(1)+' m between '+name(p)+' and '+name(q))}
 for(const [x,y,r] of M){assert.ok(x-r>-96||Math.abs(y)-r>55,L.name+' landing side');assert.ok(Math.hypot(x-BASES[1].x,y)-r>=14,L.name+' beacon')}})
console.log('ok nothing overlaps, no traps, landing side and beacon clear')
