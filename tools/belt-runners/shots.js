// pictures from the real game camera, tiled into shots/<name>.png
// node shots.js name "level@seconds,level@seconds,..." [width height]     e.g. node shots.js a "1@1,1@4,6@3,6@12"
const {start,BOTS}=require('./kit');const fs=require('fs');const [,,name='s',list='1@1,1@4,1@9',w=390,h=844]=process.argv;
(async()=>{const k=await start(),p=await k.open({w:+w,h:+h,save:{unlocked:15,stars:[],tut:1}});await p.d(BOTS);fs.mkdirSync(__dirname+'/shots',{recursive:true});const im=[];
for(const it of list.split(',')){const [l,s]=it.split('@').map(Number);
 const r=await p.d(`(function(){for(var i=1;i<3;i++)players[i].remote=false;playLevel(${l-1});SAVE.tut=1;window.resetPol();for(var i=0;i<${Math.round(s*60)};i++){if(state==='play')step(FIXED);sync(FIXED);}renderer.render(scene,cam);var q=renderer.info;return 'L${l} @'+t.toFixed(1)+'s '+state+'  calls '+q.render.calls+'  triangles '+q.render.triangles+'  geometries '+q.memory.geometries+'  textures '+q.memory.textures})()`);console.log(r);
 im.push((await p.screenshot()).toString('base64'));}
const c=Math.min(6,im.length),W=c*w,H=Math.ceil(im.length/c)*h,q=await k.browser.newPage({viewport:{width:Math.min(W,2400),height:Math.round(H*Math.min(1,2400/W))}});
await q.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat('+c+',1fr)}img{width:100%;display:block}</style>'+im.map(b=>'<img src="data:image/png;base64,'+b+'">').join(''));
await q.waitForTimeout(300);await q.screenshot({path:__dirname+'/shots/'+name+'.png'});console.log('shots/'+name+'.png');await k.close();})();
