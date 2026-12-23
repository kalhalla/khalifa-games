// look.js <who> OUT.jpg WxH spec... ; see BRIEF.md for specs. Env: Q extra query, COLS grid columns
const puppeteer=require('/home/claude/h/node_modules/puppeteer-core'),fs=require('fs'),http=require('http'),path=require('path'),cp=require('child_process');
const T='/home/claude/team',[,,who,out,size,...specs]=process.argv,[W,H]=size.split('x').map(Number);
const root=T+'/site/'+who,mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.glb':'model/gltf-binary','.mp3':'audio/mpeg'};
const srv=http.createServer((q,r)=>{let f=root+decodeURIComponent(q.url.split('?')[0]);fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});r.end(d)})});
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,wreck=specs[0]==='wreck';if(wreck)specs.shift();
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',headless:'new',protocolTimeout:900000,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage();await p.setViewport({width:W,height:H});let errs=0;
p.on('pageerror',e=>{errs++;console.log('PAGEERROR',e.message.slice(0,300))});
p.on('console',m=>{const t=m.text();if((m.type()==='error'||/THREE|AK\]|WARN|warn/.test(t))&&!/404|Failed to load|TTS|emissive/.test(t))console.log('CONSOLE',t.slice(0,500))});
// repeatable randomness, so before and after pictures match
await p.evaluateOnNewDocument(()=>{let s=12345;Math.random=()=>(s=s*16807%2147483647)/2147483647;try{localStorage.clear()}catch(e){}});
const t0=Date.now();await p.goto(`http://localhost:${port}/shackleton/index.html?debug${wreck?'&wreck2=in':''}${process.env.Q||''}`,{waitUntil:'load',timeout:240000});
for(let k=0;k<240;k++){if(await p.evaluate(()=>{const e=document.getElementById('loading');return !e||e.classList.contains('hide')}))break;await new Promise(r=>setTimeout(r,500))}
console.log('load',((Date.now()-t0)/1000).toFixed(1),'s');
const ev=async s=>{try{return await p.evaluate(s=>{const v=window.__shk(s);try{return JSON.stringify(v)}catch(e){return String(v)}},s)}catch(e){errs++;return 'ERR '+e.message.slice(0,400)}};
await ev(fs.readFileSync('/home/claude/khalifa-games/shackleton/docs/harness/playtest/pt_lib.js','utf8'));
await new Promise(r=>setTimeout(r,1500));await p.keyboard.press('Enter');
await ev(`__step(1300);keys['w']=true;__step(60);keys['w']=false;__step(30);1`);
await ev(`if(level.id!=='wreck'){__pt.place(rescue.top.x,rescue.top.z);__step(3);__pt.act('^free P-03$',{stay:true});__pt.settleReach();__step(150)}1`);await new Promise(r=>setTimeout(r,1500));await ev('__step(5)');
await ev(`window.__shoot=(c,l,fov)=>{const f0=camera.fov;if(typeof interactMarker!=='undefined'&&interactMarker)interactMarker.visible=false;scene.traverse(o=>{if(o.isSprite&&!(wreckLevel.flare===o))o.visible=false});camera.fov=fov||45;camera.position.set(...c);camera.lookAt(...l);camera.updateProjectionMatrix();camera.updateMatrixWorld();try{updateSuitLamp()}catch(e){}renderer.info.autoReset=false;renderer.info.reset();renderer.render(scene,camera);camera.fov=f0;camera.updateProjectionMatrix();return [renderer.info.render.calls,renderer.info.render.triangles]};
window.__orb=(t,d,e,a,f)=>{e*=Math.PI/180;a*=Math.PI/180;return __shoot([t[0]+d*Math.cos(e)*Math.sin(a),t[1]+d*Math.sin(e),t[2]+d*Math.cos(e)*Math.cos(a)],t,f)};
// robots and astronaut in a row on open ground, sun on their right-hand side, all facing heading h
window.__line=(x,z,h)=>{h=h||0;__pt.place(x,z,h);__step(1);robots.forEach((r,i)=>{const s=robotStates[i],k=(i-1)*1.5+(i<1?-0.0:0),px=x+Math.cos(h)*(i+1)*1.3,pz=z-Math.sin(h)*(i+1)*1.3;s.pinned=null;s.emote=null;s.pos.set(px,shackletonScene.getGroundY(px,pz)+0.5,pz);s.heading=h;s.state='idle';s.stateTimer=9;s.target=null;r.position.copy(s.pos);r.rotation.y=h});__step(8);return robots.map(r=>r.position.toArray().map(v=>+v.toFixed(2)))};
if(!'${process.env.HUD||''}'){const st=document.createElement('style');st.textContent='body *{visibility:hidden!important}canvas.world-canvas{visibility:visible!important}';document.head.appendChild(st)}1`);
const tmp=[];for(const sp of specs){const i=sp.indexOf(':'),k=i<0?sp:sp.slice(0,i),a=i<0?'':sp.slice(i+1),n=a.split(',').map(Number);let r;const O=wreck?'WL_ORIGIN':'({x:0,y:0,z:0})',gy=(x,z)=>wreck?`WL_ORIGIN.y`:`shackletonScene.getGroundY(${x},${z})`;
if(k==='js'){console.log('js',a.slice(0,80),'=>',String(await ev(a)).slice(0,1500));continue}
if(k==='line'){console.log('line =>',await ev(`__line(${a})`));continue}
if(k==='game')r=await ev(`(()=>{__pt.place(${O}.x+${n[0]},${O}.z+${n[1]},${n[2]||0});__step(40);renderer.info.autoReset=false;renderer.info.reset();frame(1/30);return [renderer.info.render.calls,renderer.info.render.triangles]})()`);
else if(k==='astro')r=await ev(`(()=>{const p=astronautRoot.position;return __orb([p.x,p.y+${n[4]||0.85},p.z],${n[0]},${n[1]},${n[2]},${n[3]||35})})()`);
else if(k==='robot')r=await ev(`(()=>{const p=robots[${n[0]}].position,g=shackletonScene.getGroundY(p.x,p.z);return __orb([p.x,g+${n[5]||0.6},p.z],${n[1]},${n[2]},${n[3]},${n[4]||35})})()`);
else if(k==='free')r=await ev(`__orb([${O}.x+${n[0]},${gy(n[0],n[2])}+${n[1]},${O}.z+${n[2]}],${n[3]},${n[4]},${n[5]},${n[6]||45})`);
else {console.log('unknown spec',sp);continue}
const f=`/tmp/lk_${who}_${tmp.length}.png`;await p.screenshot({path:f});tmp.push(f);console.log(sp,'calls,tris',r)}
await b.close();srv.close();
if(tmp.length){cp.execFileSync('python3',['-c',`
import sys;from PIL import Image
f=sys.argv[3:];C=int(sys.argv[2]);im=[Image.open(x).convert('RGB') for x in f];w,h=im[0].size;R=-(-len(im)//C);o=Image.new('RGB',(w*C,h*R))
for i,m in enumerate(im):o.paste(m,(i%C*w,i//C*h))
o.save(sys.argv[1],quality=90)`,out,String(Math.min(+(process.env.COLS||2),tmp.length)),...tmp]);console.log('saved',out,'errors',errs,((Date.now()-t0)/1000).toFixed(0)+'s')}
process.exit(errs?1:0)})().catch(e=>{console.log('FAILED',e.message);process.exit(2)});
