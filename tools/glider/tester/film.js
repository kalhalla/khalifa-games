// Store pictures and clips, filmed from the real game. Needs playwright.
// node film.js <build dir> <out dir> stills|clip   env: W H N(frames) NAME
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const [root, out, mode] = process.argv.slice(2), W = +(process.env.W || 1920), H = +(process.env.H || 1080);
const HOOK = `let _cam=null,_t=performance.now();const _rr=renderer.render.bind(renderer);renderer.render=(s,c)=>{if(window.__skip)return;if(_cam&&c===camera){c.position.set(..._cam.slice(0,3));c.up.set(0,1,0);c.lookAt(..._cam.slice(3,6));if(_cam[6]){c.fov=_cam[6];c.updateProjectionMatrix();}c.updateMatrixWorld();}_rr(s,c);};
window.g={ev:s=>eval(s),run(n){for(let i=0;i<n;i++){window.__skip=i<n-1;_t+=1000/60;frame(_t);}window.__skip=false;},
place(x,y,z,yaw=0,sp=32,pitch=0,roll=0){launch=null;pos.set(x,y,z);quat.setFromEuler(new THREE.Euler(pitch,yaw,roll,'YXZ'));vel.set(0,0,sp).applyQuaternion(quat);camPos.copy(pos).addScaledVector(vel,-.36);camPos.y+=3.4;},
rel(r,u,f,fov){const v=new THREE.Vector3(r,u,f).applyAxisAngle(new THREE.Vector3(0,1,0),Math.atan2(vel.x,vel.z)).add(pos);_cam=[v.x,v.y,v.z,pos.x,pos.y,pos.z,fov];},look(r,u,f,tr,tu,tf,fov){const a=Math.atan2(vel.x,vel.z),q=new THREE.Vector3(0,1,0),v=new THREE.Vector3(r,u,f).applyAxisAngle(q,a).add(pos),t=new THREE.Vector3(tr,tu,tf).applyAxisAngle(q,a).add(pos);_cam=[v.x,v.y,v.z,t.x,t.y,t.z,fov];},free(){_cam=null;},key(k,v){keys[k]=v;}};
window.requestAnimationFrame=()=>0;`;
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } if (p.endsWith('.html')) { const m = 'requestAnimationFrame(frame);\n\n</script>', t = d.toString(); if (t.split(m).length !== 2) throw Error('hook marker'); d = t.replace(m, () => HOOK + '\n</script>'); }
    r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(600000); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/?q=high`); await p.waitForTimeout(3000);
  await p.addStyleTag({ content: 'body>*:not(canvas){display:none!important}' });
  await require(path.resolve(process.env.SHOTS))({ p, out, mode, W, H, ev: f => p.evaluate(f), shot: (n, o = {}) => p.screenshot({ path: path.join(out, n), ...o }) });
  await b.close(); process.exit();
})().catch(e => { console.error(e); process.exit(1); });
