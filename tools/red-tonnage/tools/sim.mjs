// Loads the rules without any drawing, so matches run in Node.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const src=(process.env.RT_SRC||path.dirname(fileURLToPath(import.meta.url))+'/../src')+'/';
const code=['00-data.js','05-bigger.js','10-sim.js','15-wits.js','20-ai.js'].filter(f=>fs.existsSync(src+f)).map(f=>fs.readFileSync(src+f,'utf8')).join('\n').replace(/HARD\b/,'HARD');
export default new Function('"use strict";var sqrt01=Math.sqrt;'+code+';return {F,MAPS,UNITS,WORKS,HARD,createMatch,createAI,step,order,spawn,place,train,canPlace,free,halt,flow,cellOf,DT,GC,GR,N,near,hypot:Math.hypot,rnd}')();
