// close-ups. node look.js name "level@seconds:shot,..." [w h] [cols]
// shots: game, me, face, mate, gem, rock, seam, ship, port, belt, sky, wide   add ! to hide the interface
const {start,BOTS}=require('./kit');const fs=require('fs');const [,,name='l',list='1@4:me',w=760,h=560,cols=3]=process.argv;
const CAM=`window.SHOT=function(s){W.updateMatrixWorld(true);var m=ME(),mp=new THREE.Vector3(m.pos.x,1.1+(m.hy||0),m.pos.z),q=players[1],qp=new THREE.Vector3(q.pos.x,1.1+(q.hy||0),q.pos.z),dp=D.mesh.position.clone(),sp=new THREE.Vector3(SH.x,1.5,SH.z),r=D.r,ry=m.g.rotation.y,fx=Math.sin(ry),fz=Math.cos(ry);
function set(px,py,pz,tx,ty,tz,f){var a=W.localToWorld(new THREE.Vector3(px,py,pz)),b=W.localToWorld(new THREE.Vector3(tx,ty,tz));cam.position.copy(a);cam.up.set(0,1,0).transformDirection(W.matrixWorld);cam.lookAt(b);cam.fov=f||38;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);sky.position.copy(cam.position);}
meMark.visible=false;
if(s==='me')set(mp.x+fx*3.2+fz*3.4,mp.y+1.3,mp.z+fz*3.2-fx*3.4,mp.x,mp.y,mp.z,36);
else if(s==='back')set(mp.x-fx*3.4+fz*2.6,mp.y+1.2,mp.z-fz*3.4-fx*2.6,mp.x,mp.y,mp.z,36);
else if(s==='face')set(mp.x+fx*2.2+fz*0.9,mp.y+0.75,mp.z+fz*2.2-fx*0.9,mp.x,mp.y+0.45,mp.z,30);
else if(s==='mate')set(qp.x+4.2,qp.y+1.4,qp.z+2.4,qp.x,qp.y,qp.z,36);
else if(s==='gem')set(dp.x+r*3.2,dp.y+r*1.5,dp.z-r*2.6,dp.x,dp.y,dp.z,34);
else if(s==='rock')set(9,7,-12,0,0.5,-1.5,42);
else if(s==='seam')set(SEAM[0].x+4,3.6,SEAM[0].z-5,SEAM[0].x,0.8,SEAM[0].z,36);
else if(s==='ship')set(sp.x+11,8,sp.z+15,sp.x,1.8,sp.z,36);
else if(s==='shipback')set(sp.x-12,7,sp.z-16,sp.x,1.8,sp.z-3,36);
else if(s==='port')set(sp.x+1.2,3.4,sp.z+10,sp.x,1.4,sp.z,36);
else if(s==='belt')set(10,-2,-16,-14,-16,-46,40);
else if(s==='sky')set(0,4,0,-60,10,-150,58);
else if(s==='wide')set(20,16,14,0,0,-14,50);};1`;
(async()=>{const k=await start(),p=await k.open({w:+w,h:+h,save:{unlocked:15,stars:[],tut:1}});await p.d(BOTS);await p.d(CAM);fs.mkdirSync(__dirname+'/shots',{recursive:true});const im=[];
for(const it of list.split(',')){const m=it.match(/^(\d+)@([\d.]+):(\w+)(!?)$/);const l=+m[1],s=+m[2];
 const r=await p.d(`(function(){for(var i=1;i<3;i++)players[i].remote=false;playLevel(${l-1});SAVE.tut=1;window.resetPol();for(var i=0;i<${Math.round(s*60)};i++){if(state==='play')step(FIXED);sync(FIXED);}if('${m[3]}'!=='game')window.SHOT('${m[3]}');if(window.__draw)window.__draw();else if(typeof draw==='function')draw();else draw();document.getElementById('hud').style.visibility=${m[4]||m[3]!=='game'?"'hidden'":"''"};var q=renderer.info;return '${it} '+state+' calls '+q.render.calls+' tris '+q.render.triangles})()`);console.log(r);
 im.push(await p.d("(function(){draw();return renderer.domElement.toDataURL('image/jpeg',0.93)})()"));}
const c=Math.min(+cols,im.length),W=c*w,H=Math.ceil(im.length/c)*h,q=await k.browser.newPage({viewport:{width:W,height:H}});
await q.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat('+c+',1fr)}img{width:100%;display:block}</style>'+im.map(b=>'<img src="'+b+'">').join(''));
await q.waitForTimeout(300);await q.screenshot({path:__dirname+'/shots/'+name+'.jpg',type:'jpeg',quality:90});console.log('shots/'+name+'.jpg');await k.close();})();
