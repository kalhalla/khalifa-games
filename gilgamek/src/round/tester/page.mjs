// One stage of the page test: node page.mjs <copy> <out> <places|blasts|screens>. Run it through page.sh, which queues.
// Results go to <out>/<stage>.json as they come, so a stage that is cut off still shows how far it got.
import {createRequire} from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const puppeteer=(await import(createRequire('/tmp/pp/x.js').resolve('puppeteer-core'))).default
const [copy,out,stage]=process.argv.slice(2),shots=path.join(out,'shots'),R={stage,done:false,errors:[],warnings:[]},save=()=>fs.writeFileSync(path.join(out,stage+'.json'),JSON.stringify(R,null,1)),t00=Date.now(),say=(...a)=>console.log(((Date.now()-t00)/1000).toFixed(0)+'s',...a)
const imp=f=>import(pathToFileURL(path.join(copy,'src/duel',f)).href),{REGIONS}=await imp('regions.mjs'),{KIND,PLACE}=await imp('places.mjs'),{LAYOUTS}=await imp('sim.mjs')
const regOf=k=>Math.max(0,REGIONS.findIndex(r=>r.place===k))
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:600000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
let where='loading'
async function open(w,h,capture,dpr=1.5){
 const p=await b.newPage();await p.setViewport({width:w,height:h,deviceScaleFactor:dpr,isMobile:true,hasTouch:true})
 p.on('pageerror',e=>R.errors.push(where+': '+e.message.slice(0,300)))
 p.on('console',m=>{const t=m.text();if(/GPU stall|swiftshader|Automatic fallback/i.test(t))return;if(m.type()==='error')R.errors.push(where+': '+t.slice(0,300));else if(['warning','warn'].includes(m.type()))R.warnings.push(where+': '+t.slice(0,300))})
 // count and time the drawing without doing it: with __nodraw set the draw calls go nowhere, so only the script's own time is left
 await p.evaluateOnNewDocument(()=>{const P=WebGL2RenderingContext.prototype;for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements']){const f=P[k];P[k]=function(...a){if(!window.__nodraw)return f.apply(this,a)}}})
 const t=Date.now();await p.goto('file://'+path.join(out,'build/dist/duel.html')+(capture?'?capture':''));await p.waitForFunction('window.ready===1&&gm.globe.mapReady()',{timeout:180000});R.load=Date.now()-t
 return p}
const boot=p=>p.evaluate(()=>{
 window.kill=(id,kp=2)=>{const u=gm.s.units[id];u.kp=kp;gm.hurt(gm.s,u,1e6,1,.3,kp)};window.fell=(id,kx=1,ky=.2)=>gm.hurtWork(gm.s,gm.s.works[id],1e6,kx,ky)
 window.lookAt=(x,y,d)=>{const L=gm.view.look;if(x==='fight'){const s=gm.s;let n=0;x=y=0;for(const q of s.shots){x+=q.x1;y+=q.y1;n++}if(!n)for(const c of s.cohorts)if(c.alive){x+=c.mx;y+=c.my;n++}x/=n||1;y/=n||1}L.x=x;L.y=y;L.d=d}
 window.count=draw=>{window.__nodraw=!draw;const I=gm.view.info;I.autoReset=false;I.reset();const t0=performance.now();gm.view.frame(gm.s,gm.s.time,1/60,1,gm.sel);const ms=performance.now()-t0;window.__nodraw=false;return {calls:I.render.calls,tris:I.render.triangles,ms:+ms.toFixed(2)}}
 window.glErr=()=>{const g=document.querySelector('body>canvas').getContext('webgl2');return g?g.getError():0}
 window.begin=r=>{gm.home();const t0=performance.now();gm.pickRegion(r);document.querySelector('#sbtns button').click();const t1=performance.now();gm.attack();gm.s.auto=true;return {load:Math.round(t1-t0),attack:Math.round(performance.now()-t1)}}
 window.until=t=>{while(gm.s.time<t-1e-6&&!gm.s.result)gm.run(1);return gm.s.time}
})
const pic=async(p,name,x,y,d)=>{const r=await p.evaluate((x,y,d)=>{lookAt(x,y,d);const c=count(true);return {...c,e:glErr(),t:+gm.s.time.toFixed(1)}},x,y,d);if(r.e)R.warnings.push(`${where}: WebGL error ${r.e} drawing ${name}`);await p.screenshot({path:path.join(shots,name+'.png')});r.file=name;return r}
const NOHUD='body>*:not(canvas){display:none!important}'
save()
try{
if(stage==='places'){
 const p=await open(390,844,true);await p.addStyleTag({content:NOHUD});await boot(p);say('open',R.load);R.places=[]
 for(let k=0;k<LAYOUTS.length;k++){const r=regOf(k),q={k,r,name:REGIONS[r].name,mirror:!!LAYOUTS[k].flip,views:{},peak:{calls:0,tris:0},samples:[]};where=q.name;R.places.push(q);save()
  q.load=await p.evaluate(r=>begin(r),r);await p.evaluate(()=>until(.1))
  q.views.landing=await pic(p,`landing_${k}`,-100,0,110);q.views.beacon=await pic(p,`beacon_${k}`,100,0,110)
  // a sample every 5 s from high and from the fight, counted and not drawn; real pictures at 25, 30 and 60 s
  for(let t=5;t<=245;t+=5){
   const a=await p.evaluate(t=>{const s=gm.s,n=Math.round((t-s.time)*30),ms=[];for(let i=0;i<n&&!s.result;i++){const t0=performance.now();gm.run(1);ms.push(+(performance.now()-t0).toFixed(2))}
     lookAt(0,0,400);const high=count(false);lookAt('fight',0,150);const f=count(false),f2=count(false);return {t:s.time,ms,high,f,f2,over:!!s.result,alive:s.count.join(' v '),fallen:s.works?s.works.filter(w=>!w.alive).length:null}},t)
   q.samples.push(a);for(const v of [a.high,a.f]){const w=`${v===a.high?'high':'fight'} ${a.t.toFixed(0)} s`;if(v.calls>q.peak.calls){q.peak.calls=v.calls;q.peak.callsAt=w}if(v.tris>q.peak.tris){q.peak.tris=v.tris;q.peak.trisAt=w}}
   if(t===25)q.views.high=await pic(p,`high_${k}`,0,0,400);if(t===30)q.views.fight30=await pic(p,`fight30_${k}`,'fight',0,150);if(t===60||a.over&&t<60)q.views.fight60=await pic(p,`fight60_${k}`,'fight',0,150)
   if(a.over){q.over=+a.t.toFixed(0);break}}
  for(const n in q.views){const v=q.views[n];if(v.calls>q.peak.calls){q.peak.calls=v.calls;q.peak.callsAt=n}if(v.tris>q.peak.tris){q.peak.tris=v.tris;q.peak.trisAt=n}}
  say(q.name,'over at',q.over,JSON.stringify(q.peak),JSON.stringify(q.load));save()}
 where='landscape';await p.close();const l=await open(1264,691,true,1);await l.addStyleTag({content:NOHUD});await boot(l);await l.evaluate(()=>{begin(0);until(28)});R.landscape=await pic(l,'landscape','fight',0,110)
 R.done=true}
if(stage==='blasts'){
 const p=await open(390,844,true);await p.addStyleTag({content:NOHUD});await boot(p);R.strips={}
 const TS=[.04,.25,.7,1.5,3,7]
 const fuel=Object.keys(KIND).filter(k=>KIND[k].fuel).sort((a,b)=>KIND[b].fuel-KIND[a].fuel),find=ks=>{for(const kd of ks)for(let k=0;k<PLACE.length;k++){const i=PLACE[k].build.findIndex(q=>q[0]===kd);if(i>=0)return {k,id:i,kd}}return null}
 for(const [name,w] of [['fuel',find(['tanks','refinery','plant',...fuel])],['building',find(['tower','block','hall','court','dome','house'])],['tank',{k:0,tank:1}]]){
  if(!w){R.strips[name]=null;continue}
  where='blast: '+name;const r=regOf(w.k),st={what:w.kd||'tank',region:REGIONS[r].name,frames:[]};R.strips[name]=st
  const pos=await p.evaluate((r,w)=>{begin(r);gm.s.auto=false;gm.run(30);const s=gm.s;let x,y,t0=s.time,what=w.kd
    if(w.tank){const u=s.units.filter(u=>u.type!=='marine'&&u.alive).sort((a,b)=>(/^T/.test(b.type)-/^T/.test(a.type))||b.max-a.max)[0];x=u.x;y=u.y;what=u.type;kill(u.id,2)}else{const b=s.works[w.id];x=b.x;y=b.y;fell(w.id)}
    gm.view.events(s.events,s.time,gm.sel,s);s.events.length=0;return {x,y,t0,what}},r,w);st.what=pos.what
  const d=w.tank?62:100;for(let i=0;i<TS.length;i++){await p.evaluate(t=>until(t),pos.t0+TS[i]);const c=await pic(p,`${name}_${i}`,pos.x,pos.y,d);c.age=TS[i];st.frames.push(c)}say(name,JSON.stringify(st.frames.map(f=>[f.calls,f.tris])));save()}
 // the worst moment: five structures and a dozen machines go at once
 where='pile-up';R.pile=await p.evaluate(r=>{begin(r);until(20);const s=gm.s;let peak={calls:0,tris:0,ms:0};const w=(s.works||[]).filter(w=>w.alive).slice(0,5),v=s.units.filter(u=>u.alive&&u.type!=='marine').slice(0,12);for(const q of w)fell(q.id);for(const u of v)kill(u.id,2);gm.view.events(s.events,s.time,gm.sel,s);s.events.length=0;for(let i=0;i<12;i++){gm.run(5);for(const at of [[0,0,400],['fight',0,150]]){lookAt(...at);const c=count(false);peak={calls:Math.max(peak.calls,c.calls),tris:Math.max(peak.tris,c.tris),ms:Math.max(peak.ms,c.ms)}}}return {...peak,works:w.length,machines:v.length}},regOf(0))
 // and the next battle on the same ground must be clean
 R.mended=await p.evaluate(r=>{begin(r);gm.run(1);lookAt(0,0,400);count(false);return {fallen:gm.view.fallen?gm.view.fallen.length:null,dead:gm.s.works?gm.s.works.filter(w=>!w.alive).length:null}},regOf(0))
 R.done=true}
if(stage==='screens'){
 // the live page with its own loop, pressed as a player would press it
 R.steps=[];let n=0;const wait=ms=>new Promise(r=>setTimeout(r,ms))
 for(const [W,H,tag] of [[390,844,'phone'],[844,390,'side']]){
 where=tag+' open';const p=await open(W,H,false,1)
 const press=async(sel,text)=>p.evaluate((sel,text)=>{const e=[...document.querySelectorAll(sel)].find(e=>(!text||e.textContent.includes(text))&&e.getClientRects().length);if(!e)return false;const b=e.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,h=document.elementFromPoint(x,y);e.click();return !h||h===e||e.contains(h)||h.contains(e)?true:'covered by '+(h.id||h.className||h.tagName)},sel,text)
 const look=async(name,expect,ms=1200)=>{await wait(ms);const file=`screen_${String(n++).padStart(2,'0')}`;const q=await p.evaluate(()=>{const bad=[],W=innerWidth,H=innerHeight;for(const e of document.querySelectorAll('button,h1,h2,p,li,input,#clock,#map')){if(e.closest('#gtags,#tags,#hlist'))continue;const st=getComputedStyle(e),g=document.createRange();g.selectNodeContents(e);const r=/^H\d$/.test(e.tagName)&&parseFloat(st.letterSpacing)>8?(q=>({left:q.left,right:q.right-parseFloat(st.letterSpacing),top:q.top,bottom:q.bottom,width:q.width,height:q.height}))(g.getBoundingClientRect()):e.getBoundingClientRect();if(!r.width||st.visibility==='hidden'||st.opacity==='0'||!e.getClientRects().length)continue;const nm=(e.id||e.className||e.tagName.toLowerCase())+(e.textContent?' "'+e.textContent.trim().slice(0,18)+'"':'');const sheet=e.closest('#sheet');if(r.left<-2||r.right>W+2||!sheet&&(r.top<-2||r.bottom>H+2))bad.push(nm+' runs off the screen');else if(e.scrollWidth>e.clientWidth+3&&e.tagName==='BUTTON')bad.push(nm+' text does not fit');if(e.tagName==='BUTTON'&&(r.height<34||r.width<30))bad.push(nm+' is only '+Math.round(r.width)+'x'+Math.round(r.height))}
    const sh=document.getElementById('sheet');if(sh&&sh.getClientRects().length&&sh.scrollHeight>sh.clientHeight+2)bad.push('sheet needs scrolling ('+sh.scrollHeight+' in '+sh.clientHeight+')');return {scene:gm.scene,mode:gm.mode,title:document.getElementById('stitle').textContent,bad}})
  await p.screenshot({path:path.join(shots,file+'.png')});const step={tag,name,file,...q};if(expect&&!expect(q))step.fail=`got scene ${q.scene}, mode ${q.mode}, "${q.title}"`;R.steps.push(step);say(tag,name,q.scene,q.mode,step.fail||'');save()}
 const must=async(what,sel,text)=>{where=tag+' '+what;const r=await press(sel,text);if(r!==true)R.steps.push({tag,name:what,fail:r?`its button is ${r}`:`there is no such button`})}
 where=tag+' globe';await look('globe',q=>q.scene==='globe',2000)
 await must('choose a region','.gtag');await look('region',q=>q.scene==='sheet'&&q.mode==='region')
 if(tag==='phone'){await must('defend','#sbtns button','Defend');await look('setup',q=>q.scene==='setup')
  await must('pick a squad','.chip');where='phone place';const ok=await p.evaluate(()=>{const c=gm.s.cohorts.find(c=>gm.sel.has(c.id));if(!c)return false;gm.place(80,-30);const e=gm.s.cohorts.find(q=>q.team===1&&q.idx===c.idx);return Math.hypot(e.x-80,e.y+30)<25});if(!ok)R.steps.push({tag,name:'place a squad',fail:'the squad did not go where it was put'})
  await must('standing order','#stances button','Hunt');await look('squad placed',q=>q.scene==='setup')
  await must('vehicles','#bveh');await look('hangar',q=>q.scene==='hangar');await must('another class','#hclass button:last-child');await look('hangar, class 6',q=>q.scene==='hangar');await must('hangar done','#hdone')
  await must('get link','#blink');await look('send it',q=>q.scene==='sheet');await must('back','#sbtns button','Back')
  await must('test defence','#btest');await look('test',q=>q.scene==='battle'&&q.mode==='test',4000);await must('pause','#pause');await look('paused in test',null,500);await must('leave','#quit');await wait(400);await must('home','#bhome');await wait(800);await must('choose a region','.gtag')}
 await wait(500);await must('attack this region','#sbtns button','Attack');await look('brief',q=>q.scene==='sheet'&&q.mode==='brief')
 await must('attack','#sbtns button','Attack');await look('battle',q=>q.scene==='battle'&&q.mode==='attack',2500)
 await must('pick a squad','.chip');where=tag+' order';const o=await p.evaluate(()=>{const id=[...gm.sel][0];if(id==null)return 'no squad picked';gm.give('advance',-40,0);const c=gm.s.cohorts[id];return c.order==='advance'?'':'order not taken: '+c.order});if(o)R.steps.push({tag,name:'give an order',fail:o});await look('order given',q=>q.scene==='battle',2500)
 await must('pause','#pause');const t1=await p.evaluate(()=>gm.s.time);await look('paused',null,900);if(await p.evaluate(()=>gm.s.time)!==t1)R.steps.push({tag,name:'pause',fail:'the battle goes on while paused'});await must('resume','#resume')
 where=tag+' finish';await p.evaluate(()=>{gm.s.bases[1].hp=0});await p.waitForFunction("gm.scene==='sheet'",{timeout:60000}).catch(()=>R.steps.push({tag,name:'finish',fail:'no result sheet within 60 s of the beacon falling'}));await look('result',q=>q.scene==='sheet'&&/taken|destroyed/i.test(q.title))
 await must('back to Mars','#sbtns button','Mars');await look('globe after a win',q=>q.scene==='globe')
 // a link opened by a friend
 if(tag==='phone'){where='phone link';const url=await p.evaluate(()=>{gm.pickRegion(3);[...document.querySelectorAll('#sbtns button')][0].click();const d=gm.duel;return gm.urlFor({v:d.v,n:'Sam',s:d.s,t:d.t,f:d.f,c:d.c})});await p.goto('about:blank');await p.goto(url);await p.waitForFunction('window.ready===1',{timeout:120000});await look('a link opened',q=>q.scene==='sheet'&&/Sam/.test(q.title))}
 await p.close()}
 R.done=true}
}catch(e){R.crash=where+': '+(e.stack||String(e)).slice(0,500);say('CRASH',R.crash)}
save();await b.close();process.exit(R.crash?1:0)
