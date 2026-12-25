// back-to-back frames: node strip.js name level startSeconds count [every=1] [w h]   Also prints how much each frame differs from the last.
const {start,BOTS}=require('./kit');const fs=require('fs');const [,,name='st',l=1,s=4,n=8,ev=1,w=640,h=400]=process.argv;
(async()=>{const k=await start(),p=await k.open({w:+w,h:+h,save:{unlocked:15,stars:[],tut:1}});await p.d(BOTS);
await p.d(`(function(){for(var i=1;i<3;i++)players[i].remote=false;playLevel(${l-1});SAVE.tut=1;window.resetPol();for(var i=0;i<${Math.round(s*60)};i++){if(state==='play')step(FIXED);sync(FIXED);}})()`);const im=[];
for(let i=0;i<n;i++)im.push(await p.d(`(function(){for(var i=0;i<${ev};i++){if(state==='play')step(FIXED);sync(FIXED);}draw();return renderer.domElement.toDataURL('image/jpeg',0.92)})()`));
const c=Math.min(4,im.length),q=await k.browser.newPage({viewport:{width:c*w,height:Math.ceil(n/c)*h}});await q.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat('+c+',1fr)}img{width:100%;display:block}</style>'+im.map(b=>'<img src="'+b+'">').join(''));await q.waitForTimeout(300);await q.screenshot({path:__dirname+'/shots/'+name+'.jpg',type:'jpeg',quality:88});
im.forEach((b,i)=>fs.writeFileSync('/tmp/f_'+String(i).padStart(3,'0')+'.jpg',Buffer.from(b.slice(23),'base64')));await k.close();})();
