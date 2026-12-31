// Loads the rules without any drawing. The computer players come from Red Tonnage and are only used for testing.
import fs from 'fs';import path from 'path';import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)),src=here+'/../src/';
const ai=fs.readFileSync(here+'/../../red-tonnage/src/20-ai.js','utf8');
const code=['00-data.js','04-exact.js','05-bigger.js','10-sim.js','15-wits.js','17-live.js'].map(f=>fs.readFileSync(src+f,'utf8')).join('\n');
export const load=()=>new Function('"use strict";var sqrt01=Math.sqrt;'+code+'\n'+ai+';return {F,MAPS,UNITS,WORKS,HARD,BUILD,GUARD,createAI,step,late,makeLive,carry,mark32,Lockstep,putIds,getIds,tenth,tally,canPlace,DT,XMcos:XM.cos,XMsin:XM.sin}')();
export default load();
