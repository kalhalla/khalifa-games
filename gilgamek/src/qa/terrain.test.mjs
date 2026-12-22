// The cliffs you see must be the cliffs the rules know: anywhere a unit can stand has to be close to flat ground.
import assert from 'node:assert/strict'
import * as T from 'three'
import {MESAS,LAYOUTS,F,useLayout} from '../src/duel/sim.mjs'
import {buildTerrain,groundAt,base} from '../src/duel/terrain.mjs'
LAYOUTS.forEach((L,k)=>{if(k>3)return;useLayout(k);buildTerrain(new T.MeshBasicMaterial(),L.place);let all=0,high=0,worst=0,inside=0,low=0
 for(let x=-140;x<=140;x+=1)for(let y=-78;y<=78;y+=1){const d=Math.min(...MESAS.map(([a,b,r])=>Math.hypot(x-a,y-b)-r)),h=groundAt(-y,-x)-base(-y,-x)
  if(d>1.7){all++;if(h>2.2)high++;worst=Math.max(worst,h)}
  const c=Math.min(...MESAS.filter(m=>m[3]===0).map(([a,b,r])=>Math.hypot(x-a,y-b)-r));if(c<-3.5){inside++;if(h<2.5)low++}}
 console.log(L.name,'standing ground that is on a wall',(100*high/all).toFixed(1)+'%, worst',worst.toFixed(1)+' m; rock drawn too low',(100*low/inside).toFixed(1)+'%')
 if(!process.argv[2]){assert.ok(high/all<.012);assert.ok(low/inside<.04)}})
console.log('ok the cliffs drawn match the cliffs in the rules')
