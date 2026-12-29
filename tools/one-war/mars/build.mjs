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
  b.onLoad({filter:/src\/ink\.mjs$/},a=>({contents:swap(swap(fs.readFileSync(a.path,'utf8'),'env.span.value=span/36','env.span.value=Math.max(1.15,span/36)'),' float f=1.-smoothstep(fade.x','vec4 pa=vec4(b.a,c.a,d.a,e.a);ink*=1.-.92*max(1.-step(.012,abs(a.a-.955)),max(max(1.-step(.012,abs(pa.x-.955)),1.-step(.012,abs(pa.y-.955))),max(1.-step(.012,abs(pa.z-.955)),1.-step(.012,abs(pa.w-.955)))));\n float f=1.-smoothstep(fade.x'),loader:'js',resolveDir:path.dirname(a.path)}))
  // bigger, softer, more natural blasts than Mars Wars draws: more puffs, smooth fire and smoke, feathered edges, no ink line round smoke
  b.onLoad({filter:/duel\/boom\.mjs$/},a=>{let s=fs.readFileSync(a.path,'utf8');for(const [x,y] of [
   ['new Pool(720)','new Pool(1700)'],['new Pool(420),gc','new Pool(700),gc'],['full=lobes.n>330','full=lobes.n>900'],['let now=0,','let thin=0,now=0,'],
   ["R()<(dense?.25:.7)*sat((lobes.n-260)/300)","R()<max(thin,(dense?.25:.7)*sat((lobes.n-800)/700))"],
   [' const KINDS={\n',' const KINDS={\n'+fs.readFileSync(here+'/blasts.js','utf8')],
   // a cleared pool keeps nothing: puffs left from warming up showed for a frame at a time in the first seconds
   ['{p.clear();p.buf.clearUpdateRanges()}','{p.clear();p.a.fill(0);p.lo=1e9;p.hi=-1;p.buf.clearUpdateRanges();p.buf.needsUpdate=true}'],
   ['  // break a structure into its parts',`  set thin(v){thin=v},
  // one puff of a shell's trail
  puff(t,x,y,z,k,life,hot){const l=RR(0,1);lobes.add(x,y,z,t,RR(-.25,.25)*k,RR(-.1,.25)*k,RR(-.25,.25)*k,life*(.75+.5*l),.42*k,(1+.45*l)*k,.35,2.4,l<.4?0xf2e8da:l<.75?0xd8cabb:0xb3a598,hot,R()*50,.15)},
  // break a structure into its parts`],
   ['if(r>.68+.44*h.b-.1*k.z||h.b+.35*(1.-r)<smoothstep(.62,1.,k.z)*1.05)discard;','float ign=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));float thinning=1.-smoothstep(.3,1.,k.z)*.92,soft=1.-smoothstep(.34+.42*h.b,.80+.5*h.b,r+.12*k.z);if(ign>thinning*soft*1.35)discard;'],
   ['mid=smoothstep(-.02,.05,l),hi=smoothstep(.46,.53,l)','mid=smoothstep(-.35,.4,l),hi=smoothstep(.3,.95,l)'],
   ['smoothstep(.21,.25,l)','smoothstep(.05,.5,l)'],['smoothstep(.30,.36,h.b)','smoothstep(.15,.6,h.b)'],
   ['smoothstep(.20,.23,t)','smoothstep(.10,.30,t)'],['smoothstep(.38,.41,t)','smoothstep(.26,.50,t)'],['smoothstep(.62,.65,t)','smoothstep(.46,.74,t)'],['smoothstep(.98,1.01,t)','smoothstep(.74,1.05,t)'],['c=mix(c,f,smoothstep(.08,.10,t))','c=mix(c,f,smoothstep(.02,.16,t))'],
   ['varying vec2 q;void main(){vec4 c=lobe();q=position.xy;','varying vec2 q;void main(){vec4 c=lobe();c.w*=1.-smoothstep(.3,.7,(clock-iA.w)/iB.w);q=position.xy;'],
   ['gl_FragColor=vec4(c,.36);','gl_FragColor=vec4(c,.955);']])s=swap(s,x,y);return {contents:s,loader:'js',resolveDir:path.dirname(a.path)}})
  b.onLoad({filter:/duel\/groundmap\.mjs$/},a=>({contents:swap(fs.readFileSync(a.path,'utf8'),'SIZE=2560','SIZE=2048'),loader:'js',resolveDir:path.dirname(a.path)}))}}]})
console.log('one-war/mars.js',(fs.statSync(here+'/../../../one-war/mars.js').size/1048576).toFixed(2)+' MB',units.map(u=>u.id+' '+u.name).join(', '))
