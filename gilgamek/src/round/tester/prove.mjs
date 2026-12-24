// Can each check fail? Makes deliberately broken copies in a new folder under /tmp, runs the judge on each and looks for the complaint.
//   node round/tester/prove.mjs <good copy> [name ...]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url)),good=path.resolve(process.argv[2]),want=process.argv.slice(3),root=fs.mkdtempSync(path.join(os.tmpdir(),'mars-broken-'))
// name: [file, find, replace, rules options, what the judge must say]
const PLACE0="{name:'desert',rim:14,rimH:6,"
const C={
 sealed:['places.mjs',"rocks:[[-66,58,9],","rocks:[...Array.from({length:21},(_,i)=>[0,-80+i*8,6]),[-66,58,9],",'--only static',/cannot reach .* beacon/],
 overlap:['places.mjs',"build:[['refinery',-50,-46,0],","build:[['refinery',-50,-46,0],['hall',-48,-44,0],",'--only static',/hall#1\/refinery#0/],
 oneway:['places.mjs',"rocks:[[-66,58,9],","rocks:[...Array.from({length:21},(_,i)=>[0,-80+i*8,6]).filter((_,i)=>i<9||i>12),[-66,58,9],",'--only static',/only one way in/],
 unhealed:['sim.mjs',"if(k===current&&!torn)return k","if(k===current)return k",'--only fall',/does not start whole/],
 footprint:['sim.mjs',"{m[2]*=.7;m[3]=4}","{}",'--only fall',/fallen but still blocks/],
 inside:['sim.mjs'," const spd=hypot(u.vx,u.vy)\n"," if(u.id%40===3&&s.time>2){u.x=52;u.y=-20}\n const spd=hypot(u.vx,u.vy)\n",'--only battles --battles 1 --regions 0',/pushed inside rock or a standing building .*block/],
 stuck:['sim.mjs'," const spd=hypot(u.vx,u.vy)\n"," if(u.team===0&&u.id%10===3){u.x=u.px;u.y=u.py}\n const spd=hypot(u.vx,u.vy)\n",'--only battles --battles 1 --regions 0',/CERTAIN FAULTS[^]*stayed put over 6 s[^]*SMALLER/],
 wedged:['sim.mjs'," const spd=hypot(u.vx,u.vy)\n"," if(!T.marine&&!T.air&&u.team===0&&s.time>2){u.x=62;u.y=54;u.vx=u.vy=0}\n const spd=hypot(u.vx,u.vy)\n",'--only battles --battles 1 --regions 1',/wedged for 2 s[^\n]*\(\d/],
 outside:['sim.mjs',"u.x=clamp(u.x+u.vx*dt,-F.W/2+2,F.W/2-2)","u.x=u.id===5?150:clamp(u.x+u.vx*dt,-F.W/2+2,F.W/2-2)",'--only battles --battles 1 --regions 0',/outside the field: /],
 endless:['sim.mjs',"s.tick>=F.TIME*F.HZ?[1,'time']:null","null",'--only battles --battles 1 --regions 0',/do not end by the clock/,[["T.speed*(c.order==='retreat'?1.12:1)","0"]]],
 mute:['sim.mjs',"if(u.cool>0||","if(u.id%2||u.cool>0||",'--only battles --battles 1 --regions 0',/stand still with an enemy[^]*dead never fired/],
 acts:['sim.mjs',"act:'',actT:0}","act:'',actT:0};if(u.id%9===0)u.act='prone';if(0)u.act='throw'",'--only battles --battles 1 --regions 0',/act 'throw' but no unit did it[^]*units that go prone, per battle/],
 random:['sim.mjs',"return s.seed/4294967296}","return Math.random()}",'--only same,link --regions 0',/same seed gives a different battle[^]*replay does not match[^]*Math\.random/],
 deaf:['sim.mjs',"c.gx=clamp(x,-F.W/2+4,F.W/2-4)","x=c.x+5;y=c.y;c.gx=clamp(x,-F.W/2+4,F.W/2-4)",'--only orders',/never got there[^]*told to fall back|told to fall back[^]*never got there|never got there/],
 syntax:['sim.mjs',"export const layout=()=>current","export const layout=()=>}",'--only static',/do not load/]}
let bad=0
for(const [n,[file,a,b,args,say,more=[]]] of Object.entries(C)){if(want.length&&!want.includes(n))continue
 const d=path.join(root,n);fs.mkdirSync(d);fs.cpSync(path.join(good,'src'),path.join(d,'src'),{recursive:true});fs.symlinkSync(fs.realpathSync(path.join(good,'node_modules')),path.join(d,'node_modules'))
 const f=path.join(d,'src/duel',file);let s=fs.readFileSync(f,'utf8'),miss=false;for(const [p,q] of [[a,b],...more]){if(!s.includes(p))miss=true;s=s.replace(p,()=>q)}
 if(miss){console.log(n.padEnd(10),'UNTESTED: the line to break is not in this copy');continue}
 fs.writeFileSync(f,s);const r=spawnSync('node',[path.join(here,'rules.mjs'),d,...args.split(' ')],{encoding:'utf8',timeout:170000}),o=r.stdout.split('\nNUMBERS')[0]+(n==='acts'?r.stdout:''),ok=say.test(o);if(!ok)bad++
 console.log(n.padEnd(10),ok?'caught  ':'MISSED  ',(o.split('\n').find(l=>/^  - /.test(l)&&say.test(l))||o.split('\n').filter(l=>/^  /.test(l)).slice(0,2).join(' ')).trim().slice(0,170))}
console.log(bad?bad+' MISSED':'every break was caught','in',root);process.exit(bad?1:0)
