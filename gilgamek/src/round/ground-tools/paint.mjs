// draws the six ground pictures on their own (no 3D) and times old against new
import {createRequire} from 'node:module'
import fs from 'node:fs'
const req=createRequire('/tmp/pp/x.js'),puppeteer=(await import(req.resolve('puppeteer-core'))).default
const es=createRequire('/home/claude/round/ground/build.mjs')('esbuild'),out='/home/claude/round/ground-shots/'
const src=`import {paintGround} from './groundmap.mjs';import {useLayout,LAYOUTS,MESAS} from './sim.mjs';import {PLACE} from './places.mjs'
window.go=(k,show)=>{useLayout(k);const cv=window.cv||(window.cv=document.createElement('canvas'));const t=performance.now();paintGround(PLACE[k],false,cv);cv.getContext('2d').getImageData(5,5,1,1);const ms=performance.now()-t;if(!show)return ms;const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const c=o.getContext('2d');c.fillStyle='#ecc9a4';c.fillRect(0,0,o.width,o.height);c.drawImage(cv,0,0);const px=cv.width/325;c.translate(162.5*px,cv.height/2);c.scale(px,px);for(const [x,y,r,kd] of MESAS){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=kd===0?'rgba(170,84,40,.85)':kd===4?'rgba(255,255,255,.3)':'rgba(90,50,70,.3)';c.fill()}return o.toDataURL('image/jpeg',.9)}`
const b0=es.buildSync({stdin:{contents:src,resolveDir:'/home/claude/round/ground/src/duel',loader:'js'},bundle:true,format:'iife',write:false}).outputFiles[0].text
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',args:['--no-sandbox','--disable-gpu']}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto('about:blank');await p.addScriptTag({content:b0})
const ms=[];for(let k=0;k<6;k++){let m=1e9;for(let i=0;i<3;i++)m=Math.min(m,await p.evaluate(k=>go(k),k));ms.push(Math.round(m))}console.log('paint ms',ms.join(' '))
for(const k of (process.argv[2]||'').split(',').filter(Boolean)){const d=await p.evaluate(k=>go(+k,1),k);fs.writeFileSync(out+'paint'+k+'.jpg',Buffer.from(d.split(',')[1],'base64'))}
await b.close()
