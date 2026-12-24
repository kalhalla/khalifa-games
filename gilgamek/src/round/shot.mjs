// Pictures of a battle from the game's own camera. One browser at a time: run it through round/shot.sh, which queues.
//   round/shot.sh <out folder> [--size 390x844] [--hud] name::region::seconds::x,y,d[::script] ...
// region 0-9. seconds: how long the battle has run (the computer plays both sides); several, as 20,20.3,20.8, give a strip.
// x,y: what the camera looks at in field metres (x -142 landing line to 142, y -80 to 80), or 'fight' for where most shots are flying. d: 34 close to 430 whole field.
// script runs before the clock starts for the first picture, with gm (gm.s the battle), fell(id), kill(unitId, power) to hand, e.g. "fell(3)" at seconds 0,0.2,0.6
// It prints, for each picture: draw calls and triangles for the whole frame including shadows.
import {createRequire} from 'node:module'
const puppeteer=(await import(createRequire('/tmp/pp/x.js').resolve('puppeteer-core'))).default
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
let a=process.argv.slice(2),size=[390,844],hud=false;const out=a.shift();fs.mkdirSync(out,{recursive:true})
while(a[0]?.startsWith('--')){const k=a.shift();if(k==='--size')size=a.shift().split('x').map(Number);if(k==='--hud')hud=true}
const page0='file://'+path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist/duel.html')+'?capture'
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const p=await b.newPage();await p.setViewport({width:size[0],height:size[1],deviceScaleFactor:+(process.env.DPR||1.5),isMobile:true,hasTouch:true})
p.on('pageerror',e=>console.log('PAGE ERROR',e.message.slice(0,500)));p.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&!/GPU stall|swiftshader/i.test(m.text())))console.log('page says',m.text().slice(0,700))})
await p.goto(page0);await p.waitForFunction('window.ready===1&&gm.globe.mapReady()',{timeout:180000})
if(!hud)await p.addStyleTag({content:'body>*:not(canvas){display:none!important}'})
await p.evaluate(()=>{window.kill=(id,kp=2)=>{const u=gm.s.units[id];u.kp=kp;gm.hurt(gm.s,u,1e6,1,.3,kp)};window.fell=(id,kx=1,ky=.2)=>gm.hurtWork(gm.s,gm.s.works[id],1e6,kx,ky)})
for(const j of a){const [name,region,secs,at,script='']=j.split('::'),ts=secs.split(',').map(Number),shots=[]
 for(let i=0;i<ts.length;i++){
  const r=await p.evaluate(({region,t,first,at,script})=>{
   if(first){gm.home();gm.pickRegion(+region);const d=window.gm;document.querySelector('#sbtns button').click();const q=gm.duel;gm.attack();gm.s.auto=true}
   const pre=first&&script;if(pre){const {s}=gm;(0,eval)(script);gm.view.events(s.events,0,gm.sel,s)}
   while(gm.s.time<t-1e-6&&!gm.s.result)gm.run(1)
   const V=gm.view,s=gm.s;let x,y,d;if(at.startsWith('fight')){let n=0;x=y=0;for(const q of s.shots){x+=q.x1;y+=q.y1;n++}if(!n){for(const c of s.cohorts)if(c.alive){x+=c.mx;y+=c.my;n++}}x/=n||1;y/=n||1;d=+(at.split(',')[1]||120)}else [x,y,d]=at.split(',').map(Number)
   V.look.x=x;V.look.y=y;V.look.d=d;V.info.autoReset=false;const t0=performance.now();V.info.reset();gm.draw();const I=V.info.render
   return {t:+s.time.toFixed(2),calls:I.calls,tris:I.triangles,alive:s.count.join(' v '),fallen:s.works.filter(w=>!w.alive).length,at:[x|0,y|0,d]}},{region,t:ts[i],first:i===0,at,script})
  const f=path.join(out,ts.length>1?name+'_'+i:name)+'.png';await p.screenshot({path:f});shots.push(f);console.log(path.basename(f),JSON.stringify(r))}
 if(shots.length>1){execFileSync('python3',['-c',"import sys\nfrom PIL import Image\nims=[Image.open(f).convert('RGB') for f in sys.argv[2:]]\nh=min(900,ims[0].height)\nims=[i.resize((round(i.width*h/i.height),h)) for i in ims]\no=Image.new('RGB',(sum(i.width for i in ims),h));x=0\nfor i in ims:o.paste(i,(x,0));x+=i.width\no.save(sys.argv[1])",path.join(out,name+'.png'),...shots]);for(const f of shots)fs.unlinkSync(f);console.log('strip saved as',name+'.png')}
}
await b.close()
