// Pictures and costs of one island, as a visitor sees it, beside the frozen baseline.
// node look.mjs PAGE.html NAME OUT.jpg [t1,t2,t3...] [--yaw=0.6] [--zoom=2.2] [--at=x,y,z] [--phone] [--solo]
//   NAME glider stunt fitba grunt moon mascon musik sunset seaplane ice belt flyer skerry sheer derby bellweather | tour (whole planet; times are then turns in radians)
//   times: seconds into the animation. --zoom magnifies, centred on --at (diorama coordinates). --solo leaves out the baseline row.
import {createRequire} from 'module';import fs from 'fs';import {execFileSync} from 'child_process';
const require=createRequire('/opt/npm-tools/node_modules/');const {chromium}=require('playwright');
const DIR=new URL('.',import.meta.url).pathname,W0='/home/claude/work/';
const A=process.argv.slice(2),pos=A.filter(a=>!a.startsWith('--')),opt=Object.fromEntries(A.filter(a=>a.startsWith('--')).map(a=>{const[k,v]=a.slice(2).split('=');return[k,v??true]}));
const [page0,name,out,ts='4,9,14']=pos,times=ts.split(',').map(Number);
const ORDER=['glider','stunt','fitba','moon','grunt','mascon','musik','sunset','seaplane','ice','belt','flyer','skerry','sheer','derby','bellweather'],idx=ORDER.indexOf(name);if(idx<0&&name!='tour')throw 'unknown island '+name;
const three=fs.readFileSync(W0+'node_modules/three/build/three.module.js','utf8').replace('info.render.frame ++;','info.render.frame ++; globalThis.__info=info;');
const [W,H]=opt.phone?[390,844]:[640,600];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const rows=[];
async function run(file,label){
 let html=fs.readFileSync(file,'utf8');const rep=(a,c)=>{if(!html.includes(a))throw 'hook missing: '+a;html=html.replace(a,c)};
 rep('    drawPicture(t, visit, fk);','    if (window.__view) __view();\n    if (!window.__skip) drawPicture(t, visit, fk);');
 rep('  window.__planetoid = quality;','  window.__dbg = { lens, camera, islands, cam, THREE, scene, set turned(v) { turned = v; } };\n  window.__planetoid = quality;');
 const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1.5});let errs=0;
 p.on('pageerror',e=>{if(errs++<3)console.log(label,'PAGE ERROR',e.message,(e.stack||'').split('\n')[1]||'')});p.on('console',m=>m.type()=='error'&&!/ERR_|font/.test(m.text())&&console.log(label,'CONSOLE',m.text().slice(0,600)));
 await p.addInitScript(()=>{let T=0,q=[],s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};performance.now=()=>T;window.requestAnimationFrame=f=>{q.push(f);return q.length};
  window.__step=(n,ms)=>{for(let i=0;i<n;i++){T+=ms;const r=q;q=[];r.forEach(f=>f(T))}};window.__T=()=>T});
 await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.module'))return r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:three});if(u.startsWith('http://x.test/?'))return r.fulfill({contentType:'text/html',body:html});return r.abort()});
 await p.goto('http://x.test/?q=3');await p.waitForFunction(()=>window.__dbg,null,{timeout:90000,polling:300});
 await p.addStyleTag({content:'#selector,.brand,#hud,#panel,#intro,.tag,.step,header,#loading{opacity:0!important}'});
 const shots=[];let cost=null;
 if(idx>=0){
  await p.evaluate(i=>{__skip=true;__step(1,50);document.querySelectorAll('#selector button')[i].click();__step(60,50)},idx);
  await p.evaluate(o=>{const {camera,islands,cam,THREE}=__dbg,g=islands[o.i].group;__view=()=>{Object.assign(__dbg.lens,{focus:cam.radius-.6,sharp:2,near:6,far:5.5});
    if(o.yaw!==undefined){cam.gAz=cam.az=o.yaw;__dbg.turned=true}
    if(o.zoom){camera.clearViewOffset();camera.updateProjectionMatrix();camera.updateMatrixWorld();g.updateWorldMatrix(true,false);const v=new THREE.Vector3(...o.at).applyMatrix4(g.matrixWorld).project(camera),w=innerWidth*1.5,h=innerHeight*1.5,z=o.zoom;camera.setViewOffset(w,h,(v.x*.5+.5)*w-w/z/2,(.5-v.y*.5)*h-h/z/2,w/z,h/z)}}},{i:idx,yaw:opt.yaw===undefined?undefined:+opt.yaw,zoom:opt.zoom?+opt.zoom:0,at:String(opt.at||'0,1,0').split(',').map(Number)});
  for(const t of times){await p.evaluate(([n])=>{__skip=true;__step(n,40);__skip=true;__step(1,1);__skip=false;__step(1,1)},[Math.max(1,Math.round((t-(shots.length?times[shots.length-1]:0))*25))]);shots.push((await p.screenshot({type:'jpeg',quality:90})).toString('base64'))}
 }else for(const t of times){await p.evaluate(t=>{const c=__dbg.cam;c.gAz=c.az=-2.35+t;__skip=true;__step(30,40);__skip=false;__step(1,1)},t);shots.push((await p.screenshot({type:'jpeg',quality:90})).toString('base64'))}
 cost=await p.evaluate(i=>{const cnt=o=>{let tris=0,draws=0,glows=0;o.traverse(m=>{if(m.userData.glow)glows++;if(!m.isMesh&&!m.isPoints&&!m.isLine)return;draws++;const g=m.geometry;const n=(g.index?g.index.count:g.attributes.position.count)/3;if(m.isMesh)tris+=n*(m.isInstancedMesh?m.count:1)});return{tris:Math.round(tris),draws,glows}};
  const r=i>=0?cnt(__dbg.islands[i].group):{};let lights=0;__dbg.scene.traverse(o=>{if(o.isPointLight||o.isSpotLight)lights++});
  if(i>=0){const isl=__dbg.islands[i],P=Object.getPrototypeOf(performance).now.bind(performance),a=P();for(let k=0;k<400;k++)isl.animate(20+k*.016);r.animate_ms=+((P()-a)/400).toFixed(3)}
  __skip=false;__info.autoReset=false;__info.reset();__step(1,16);r.frameTris=__info.render.triangles;r.frameDraws=__info.render.calls;r.realPointLights=lights;return r},idx);
 console.log(label.padEnd(9),JSON.stringify(cost),errs?`*** ${errs} PAGE ERRORS`:'no errors');await p.close();rows.push(shots)}
if(!opt.solo){const bf='/tmp/home-baseline.html';execFileSync('python3',[DIR+'build.py',bf]);await run(bf,'baseline')}
await run(page0,'new');await b.close();
fs.writeFileSync('/tmp/look-'+process.pid+'.json',JSON.stringify({rows,out,w:Math.round(W*(opt.phone?1:.95)),h:Math.round(H*(opt.phone?1:.95))}));
execFileSync('python3',['-c',`
import json,base64,io,sys
from PIL import Image
d=json.load(open(sys.argv[1]));w,h=d['w'],d['h'];n=max(map(len,d['rows']))
s=Image.new('RGB',(w*n,h*len(d['rows'])))
for y,r in enumerate(d['rows']):
  for x,i in enumerate(r): s.paste(Image.open(io.BytesIO(base64.b64decode(i))).resize((w,h)),(x*w,y*h))
s.save(d['out'],quality=88)`,'/tmp/look-'+process.pid+'.json']);fs.unlinkSync('/tmp/look-'+process.pid+'.json');console.log('picture:',out,'(top row baseline, bottom row new)');
