// pictures of the real screen, buttons and all. node scene.js name "level@secs[:js]|..." [w h]
const {start,BOTS}=require('./kit');const [,,name,list,w=390,h=844]=process.argv;
(async()=>{const k=await start(),p=await k.open({w:+w,h:+h,save:{unlocked:15,stars:[],tut:1},touch:true});await p.d(BOTS);const im=[];
for(const it of list.split('|')){const m=it.match(/^(\d+)@([\d.]+)(?::(.*))?$/);
 console.log(it,await p.d(`(function(){NET.role='solo';playLevel(${m[1]-1});SAVE.tut=1;window.resetPol();for(var i=0;i<${Math.round(m[2]*60)}&&state==='play';i++){step(FIXED);sync(FIXED);coachTick(FIXED);}${m[3]||''};sync(FIXED);coachTick(FIXED);sync(FIXED);draw();return state+' '+players.map(function(p){return p.job+(p.tum>0?' TUM':'')+(p.weak>0?' WEAK':'')})})()`));
 im.push((await p.screenshot({type:'jpeg',quality:88})).toString('base64'));}
const c=Math.min(5,im.length),q=await k.browser.newPage({viewport:{width:c*w,height:Math.ceil(im.length/c)*h}});await q.setContent('<style>body{margin:0;display:grid;grid-template-columns:repeat('+c+',1fr)}img{width:100%;display:block}</style>'+im.map(b=>'<img src="data:image/jpeg;base64,'+b+'">').join(''));await q.waitForTimeout(300);await q.screenshot({path:'shots/'+name+'.jpg',type:'jpeg',quality:86});await k.close();})();
