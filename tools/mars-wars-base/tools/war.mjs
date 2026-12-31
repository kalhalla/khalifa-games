// Loads the rules without any drawing, so battles run in Node or Bun
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const src=path.dirname(fileURLToPath(import.meta.url))+'/../src/';
const code=['00-data.js','05-field.js','08-exact.js','10-sim.js','15-wits.js','17-war.js'].map(f=>fs.readFileSync(src+f,'utf8')).join('\n');
const R=new Function('"use strict";'+code+';return {F,MAPS,UNITS,WORKS,XM,READY,ARMIES,BUDGET,FIELDED,RAISE,step,order,makeWar,makeYard,carry,tell,foreman,canBase,badBase,baseCost,armyCost,packBase,packResult,readLink,mark16,blank,Bits,seal}')();
export default R;
// play one battle with the plain computer attacker; returns the war, its result and its orders
export function fight(base,army,seed,pilot=R.foreman){
 const s=R.makeWar({seed,base,army}),ai=pilot(s),ops=[];
 while(!s.over){const o=ai();if(o){for(const q of [].concat(o)){q.t=s.tick;ops.push(q);R.carry(s,q)}}R.step(s);s.events.length=0}
 return {s,ops,res:R.tell(s)}}
export function replay(d){const s=R.makeWar(d);let i=0;while(!s.over){while(i<d.ops.length&&d.ops[i].t===s.tick)R.carry(s,d.ops[i++]);R.step(s);s.events.length=0}return R.tell(s)}
