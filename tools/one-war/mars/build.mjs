// Bundles the Mars Wars renderer, ground, explosions, buildings and the six machines One War uses into one-war/mars.js.
// Run once after changing them: cd tools/one-war/mars && npm i && node build.mjs
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const here=path.dirname(new URL(import.meta.url).pathname),G=here+'/../../../gilgamek/src/'
const USE=['M07','M04','M09','D04','A01','A02','A06','D05'],P=JSON.parse(fs.readFileSync(G+'assets/fleet-pack.json')),bin=fs.readFileSync(G+'assets/fleet.bin'),out=[];let off=0
const put=(o,n)=>{const b=bin.subarray(o,o+n),pad=(4-off%4)%4;if(pad){out.push(Buffer.alloc(pad));off+=pad}const at=off;out.push(b);off+=n;return at}
const units=USE.map(id=>{const u={...P.units.find(u=>u.id===id)};u.pos=put(u.pos,u.nv*6);u.meta=put(u.meta,u.nv*2);u.idx=put(u.idx,u.ni*2);u.mv=put(u.mv,(1+P.NM+P.NA)*u.parts.length*14);return u})
const swap=(s,a,b)=>{if(!s.includes(a))throw Error('not found: '+a);return s.replace(a,b)}
await build({entryPoints:[here+'/entry.mjs'],bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'none',outfile:here+'/../../../one-war/mars.js',banner:{js:'/* three.js r160, MIT licence, (c) three.js authors */'},
 alias:{three:here+'/node_modules/three'},define:{__BIN__:JSON.stringify(Buffer.concat(out).toString('base64')),__PACK__:JSON.stringify({...P,units}),__POSES__:fs.readFileSync(G+'assets/marine-poses.json','utf8')},
 plugins:[{name:'one-war',setup(b){
  b.onResolve({filter:/^\.\/sim\.mjs$/},()=>({path:here+'/field.mjs'}))
  // a smaller field needs a smaller mesh and picture
  b.onLoad({filter:/duel\/terrain\.mjs$/},a=>({contents:swap(swap(swap(fs.readFileSync(a.path,'utf8'),'const NX=180,NZ=320,EX=(u)=>90*u+150*u**5,EZ=(v)=>158*v+150*v**5','const NX=140,NZ=232,EX=(u)=>78*u+120*u**5,EZ=(v)=>126*v+150*v**5'),'LX=96,LZ=164','LX=100,LZ=150'),'CX=6,CZ=8','CX=5,CZ=8'),loader:'js',resolveDir:path.dirname(a.path)}))
  // close up, the shadow area is small: keep the shadow offset from shrinking with it, or the ground stripes itself
  b.onLoad({filter:/src\/ink\.mjs$/},a=>({contents:swap(fs.readFileSync(a.path,'utf8'),'env.span.value=span/36','env.span.value=Math.max(1.15,span/36)'),loader:'js',resolveDir:path.dirname(a.path)}))
  b.onLoad({filter:/duel\/groundmap\.mjs$/},a=>({contents:swap(fs.readFileSync(a.path,'utf8'),'SIZE=2560','SIZE=2048'),loader:'js',resolveDir:path.dirname(a.path)}))}}]})
console.log('one-war/mars.js',(fs.statSync(here+'/../../../one-war/mars.js').size/1048576).toFixed(2)+' MB',units.map(u=>u.id+' '+u.name).join(', '))
