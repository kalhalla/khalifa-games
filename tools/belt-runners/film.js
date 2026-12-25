// store art, all from the real game. node film.js covers | video [land|port] | still name "level@secs" w h
// covers -> store/cover-*.png    video -> store/preview-*.mp4 (needs ffmpeg)
const {start,BOTS}=require('./kit');const fs=require('fs'),cp=require('child_process'),path=require('path');
const O=path.join(__dirname,'store');fs.mkdirSync(O,{recursive:true});
const HIDE='#hud,#toast,#coach,#stick,#share,#snd,#lobby,#panel,.hud,[id^=hud],#pause,#hint{visibility:hidden!important;opacity:0!important}body>*:not(canvas):not(style):not(script):not(#art){visibility:hidden!important}#art,#art *{visibility:visible!important}';
const mark=cp.execSync("python3 -c \"import title;print(title.wordmark())\"",{cwd:__dirname}).toString();
const SAVE={unlocked:15,stars:[],tut:1,cr:0};
// a posed haul: you in front on the rope, the stone behind you, the ship waiting
const POSE=`(function(o){for(var i=1;i<3;i++)players[i].remote=false;playLevel(o.l);SAVE.tut=1;LV.inc=0;D.lock=false;D.pop=false;D.freeT=0;hazClear();
 for(i=0;i<SEAM.length;i++)SEAM[i].pr=1;t=20;D.r=o.r;var s=D.r/1.7;D.pos=V(o.d[0],o.d[1]);D.ang=o.ang||0.5;D.vel=V(0,0);SH.x=o.s[0];SH.z=o.s[1];SH.ang=o.s[2]||0;
 for(i=0;i<3;i++){var p=players[i],q=o.p[i];p.pos=V(q[0],q[1]);p.vel=V(q[2],q[3]);p.input=V(q[2]/6,q[3]/6);p.thrusting=true;p.hy=0;
  var dx=p.pos.x-D.pos.x,dz=p.pos.z-D.pos.z,l=Math.hypot(dx,dz),c=Math.cos(-D.ang),sn=Math.sin(-D.ang),rx=dx/l*D.r,rz=dz/l*D.r;p.rope=q[4]===0?null:{type:'d',ox:rx*c-rz*sn,oz:rx*sn+rz*c,rest:l-D.r,t0:0,dur:0.1,puffed:true};}
 window.CAMP=o.c;for(i=0;i<50;i++){for(var k=0;k<3;k++){var P=players[k];P.pos.x=o.p[k][0];P.pos.z=o.p[k][1];P.vel.x=o.p[k][2];P.vel.z=o.p[k][3];}sync(1/60);}
 players.forEach(function(q){q.edge[0].visible=q.edge[1].visible=false;});meMark.visible=false;rock.visible=socket.visible=crust.visible=false;belt.visible=true;if(o.belt)belt.rotation.y=o.belt;debrisM.visible=false;inc.forEach(killInc);cam.fov=o.c[6]||50;cam.updateProjectionMatrix();cam.up.set(o.c[7]||0,1,0).normalize();cam.position.set(o.c[0],o.c[1],o.c[2]);cam.lookAt(o.c[3],o.c[4],o.c[5]);W.rotation.set(0,0,0);W.updateMatrixWorld(true);sky.position.copy(cam.position);if(o.sky)sky.rotation.set(o.sky[0],o.sky[1],o.sky[2]);
 sun.position.set(cam.position.x+(o.sun?o.sun[0]:14),24,cam.position.z+(o.sun?o.sun[1]:4));sun.target.position.set(D.pos.x,0,D.pos.z);sun.target.updateMatrixWorld();draw();return 1;})`;
module.exports={HIDE,POSE,mark,SAVE};
async function art(k,name,w,h,o,css){const p=await k.open({w,h,save:SAVE});await p.d('persist=function(){};1');await p.addStyleTag({content:HIDE+css});
 await p.evaluate(m=>{const d=document.createElement('div');d.id='art';d.innerHTML=m;document.body.appendChild(d);},mark);
 await p.d(POSE+'('+JSON.stringify(o)+')');await p.screenshot({path:O+'/'+name+'.png'});console.log('store/'+name+'.png');await p.context().close();}
const ART='#art{position:fixed;z-index:99;pointer-events:none}#art .wm{display:block;width:100%;filter:drop-shadow(0 .5vw 0 rgba(4,8,24,.55)) drop-shadow(0 0 3vw rgba(4,8,30,.7))}.wm path{fill:#f3f1ea}.wm .wl{fill:none;stroke:#ff7a1a;stroke-width:7}.wm .wg{fill:#0b86cf}.wm .wf{fill:#6fdcff}';
async function covers(){const k=await start();const S=JSON.parse(fs.readFileSync(__dirname+'/poses.json'));
 await art(k,'cover-landscape-1920x1080',1920,1080,S.land,ART+'#art{right:5%;bottom:8%;width:38%}');
 await art(k,'title',1200,630,S.land,ART+'#art{right:5%;bottom:8%;width:38%}');
 await art(k,'cover-portrait-800x1200',800,1200,S.port,ART+'#art{left:9%;bottom:6%;width:82%}');
 await art(k,'cover-square-800x800',800,800,S.sq,ART+'#art{left:7%;bottom:6%;width:62%}');await k.close();}
async function video(which){const k=await start();for(const v of which?[which]:['land','port']){const [w,h]=v==='land'?[1920,1080]:[1080,1620],cover=v==='land'?'cover-landscape-1920x1080':'cover-portrait-800x1200';
 const p=await k.open({w,h,save:SAVE});await p.d(BOTS);await p.addStyleTag({content:HIDE});
 const f=cp.spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-preset','medium','-movflags','+faststart',O+'/preview-'+v+'.mp4']);const put=b=>new Promise(r=>f.stdin.write(b)?r():f.stdin.once('drain',r));
 const cov=await k.browser.newPage({viewport:{width:w,height:h}});await cov.setContent('<body style="margin:0"><img style="width:100vw;height:100vh;object-fit:cover" src="data:image/png;base64,'+fs.readFileSync(O+'/'+cover+'.png').toString('base64')+'">');await cov.waitForTimeout(300);const c0=await cov.screenshot({type:'jpeg',quality:93});await cov.close();for(let i=0;i<20;i++)await put(c0);
 // [level, moment ('start','free','dock'), seconds before or after it, seconds shown, seed]
 const cuts=JSON.parse(fs.readFileSync(__dirname+'/poses.json')).cuts;let n=20;
 const RUN=`function(l,seed,until){var s=seed;rnd=function(){s=(s*16807)%2147483647;return s/2147483647;};var s2=seed+77;Math.random=function(){s2=(s2*16807)%2147483647;return s2/2147483647;};for(var i=1;i<3;i++)players[i].remote=false;UPG.forEach(function(u){SAVE.up[u.id]=2;});window.MODE='good';camClock=0;t=0;playLevel(l);SAVE.tut=1;window.resetPol();var f=0,k=0;while(k<until*60&&state==='play'){step(FIXED);sync(FIXED);k++;if(!f&&!D.lock)f=k/60;}return [f,k/60,state];}`;
 for(const [l,ev,off,d,seed] of cuts){const q=await p.d('('+RUN+')('+(l-1)+','+seed+',95)');const at=Math.max(0.1,(ev==='free'?q[0]:ev==='dock'?q[1]:0)+off);console.log(v,'level',l,'free at',q[0].toFixed(1),'ends',q[1].toFixed(1),q[2]);await p.d('('+RUN+')('+(l-1)+','+seed+','+at+')');
  for(let i=0;i<d*30;i++){const b=await p.evaluate(()=>__dbg("(function(){for(var j=0;j<2;j++){if(state==='play')step(FIXED);sync(FIXED);}draw();return renderer.domElement.toDataURL('image/jpeg',0.92).slice(23);})()"));await put(Buffer.from(b,'base64'));n++;}
  console.log(v,'cut level',l,'done, state',await p.d("state+' '+t.toFixed(1)"));}
 f.stdin.end();await new Promise(r=>f.on('close',r));console.log('store/preview-'+v+'.mp4',(n/30).toFixed(1)+'s');await p.context().close();}await k.close();}
if(require.main===module){const a=process.argv;(a[2]==='covers'?covers():a[2]==='video'?video(a[3]):Promise.resolve()).catch(e=>{console.error(e);process.exit(1);});}
