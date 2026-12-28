// Two phone-sized pages, one stand-in relay with the real one's rules. node qa/two.js [outdir]   needs ws and playwright-core on NODE_PATH
const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws'),pw=require('playwright-core');
const ROOT=path.join(__dirname,'../../../one-war'),OUT=process.argv[2]||'/tmp/ow';fs.mkdirSync(OUT,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png'},sl=ms=>new Promise(r=>setTimeout(r,ms));
const st={n:0,max:0,drop:0},rooms=new Map(),socks=new Set();
(async()=>{
 const web=http.createServer((q,a)=>fs.readFile(path.join(ROOT,q.url.split('?')[0].replace(/\/$/,'/index.html')),(e,d)=>{if(e){a.writeHead(404);return a.end();}a.writeHead(200,{'content-type':T[path.extname(q.url.split('?')[0])]||'text/html'});a.end(d);}));
 await new Promise(r=>web.listen(0,r));const wss=new WebSocketServer({port:0}),LAG=+process.env.LAG||60;
 wss.on('connection',(ws,q)=>{const m=q.url.match(/^\/room\/([A-Z0-9]{4,8})$/);if(!m)return ws.close();const R=rooms.get(m[1])||rooms.set(m[1],new Set()).get(m[1]);if(R.size>=8)return ws.close();
  const id=Math.random().toString(16).slice(2,10),cast=t=>setTimeout(()=>{for(const o of R)if(o!==ws)try{o.send(t)}catch(e){}},LAG);R.add(ws);socks.add(ws);cast(JSON.stringify({t:'join',id}));
  ws.on('message',d=>{const s=d.toString();st.n++;st.max=Math.max(st.max,s.length);if(s.length>600){st.drop++;return;}cast('{"f":"'+id+'","d":'+s+'}');});ws.on('close',()=>{R.delete(ws);socks.delete(ws);cast(JSON.stringify({t:'leave',id}));});});
 const base='http://localhost:'+web.address().port+'/',rel='q=0&skipdraw=1&relay='+encodeURIComponent('ws://localhost:'+wss.address().port+'/room/');
 const b=await pw.chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const errs=[];async function phone(n){const c=await b.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1}),p=await c.newPage();p.on('pageerror',e=>{errs.push(n+': '+e.message);});p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_INTERNET_DISCONNECTED/.test(m.text()))errs.push(n+': '+m.text());});return p;}
 const shot=(p,n)=>p.screenshot({path:OUT+'/'+n+'.png'}),ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)process.exitCode=1;};
 const A=await phone('host'),B=await phone('guest');
 await A.goto(base+'?'+rel);await sl(500);await shot(A,'01-home');await A.tap('#pickC');await sl(500);await shot(A,'02-host');
 const lk=(await A.inputValue('#lnk'))+'&q=0&skipdraw=1';await B.goto(lk);await sl(300);await shot(B,'03-join');await B.tap('#join');await sl(700);await shot(B,'04-guest-wait');
 ok('guest is seated as Driver',await B.evaluate(()=>role==='D'&&NET.joined));ok('host sees friend',(await A.textContent('#seatD'))==='Your friend');
 await A.tap('#start');await sl(1500);ok('both in the battle',await A.evaluate(()=>playing)&&await B.evaluate(()=>playing));
 // host buys by touch: Gun, then the yard
 await A.tap('#bG');await sl(200);await shot(A,'05-buy');let y=await A.evaluate(()=>toScr(-6.5,0,15));await A.touchscreen.tap(y.x,y.y);await sl(300);
 ok('crate bought by touch',await A.evaluate(()=>G.O.length===1&&G.cash===0));
 let pd=await A.evaluate(()=>toScr(OW.PADS[2][0],0,OW.PADS[2][1]));await A.touchscreen.tap(pd.x,pd.y);await sl(400);ok('pad 2 marked, guest told',await B.evaluate(()=>G.pad===2));await shot(B,'06-driver-told');
 await sl(2200);
 // guest: drive by the bot's brain through the real input path
 await B.evaluate(()=>{window.auto=setInterval(()=>{const real=OW.cmd;OW.cmd=(g,r,c)=>{if(c.k==='in'){inp.x=c.x;inp.z=c.z;}else order(c);};try{Bots.driver(G,window.bm||(window.bm={}),.05);}finally{OW.cmd=real;}},50);});
 for(let i=0;i<90&&!(await A.evaluate(()=>G.st.planted));i++)await sl(250);ok('guest hauled and planted the gun',await A.evaluate(()=>G.st.planted>0));await shot(B,'07-planted-driver');await shot(A,'07-planted-commander');
 await A.evaluate(()=>{window.auto=setInterval(()=>{if(playing)Bots.commander(G,window.cm||(window.cm={}),.1);},100);});
 await sl(9000);await shot(A,'08-fight-commander');await shot(B,'08-fight-driver');
 const cmp=async()=>{const f=()=>({T:G.T,e:G.E.map(e=>[e.id,+e.x.toFixed(2),+e.z.toFixed(2),Math.ceil(e.hp)]),d:[G.drv.x,G.drv.z],o:G.O.map(o=>o.id+o.st).sort().join()});const [a,g]=await Promise.all([A.evaluate(f),B.evaluate(f)]);let w=0;for(const e of a.e){const q=g.e.find(k=>k[0]===e[0]);if(q)w=Math.max(w,Math.hypot(q[1]-e[1],q[2]-e[2]));}return {lag:+(a.T-g.T).toFixed(2),foes:[a.e.length,g.e.length],worst:+w.toFixed(2),driver:+Math.hypot(a.d[0]-g.d[0],a.d[1]-g.d[1]).toFixed(2),same:a.o===g.o};};
 for(let i=0;i<4;i++){console.log('     agree',JSON.stringify(await cmp()));await sl(700);}
 // drop: the guest's phone loses its line, a bot takes over, the guest comes back by itself
 await B.context().setOffline(true);[...socks].at(-1).terminate();await sl(600);ok('bot takes the empty seat',await A.evaluate(()=>!NET.peer&&playing));await B.context().setOffline(false);for(let i=0;i<30&&!(await A.evaluate(()=>!!NET.peer));i++)await sl(300);await sl(900);ok('guest rejoined mid-battle',await A.evaluate(()=>!!NET.peer)&&await B.evaluate(()=>playing&&G.E.length+G.O.length>0));console.log('     agree',JSON.stringify(await cmp()));
 // the host's line drops too
 [...socks][0].terminate();await sl(2500);ok('host line restored',await A.evaluate(()=>!!NET.peer&&NET.ws&&NET.ws.readyState===1));
 // the host leaves the page (as when sharing a link): the browser stops drawing and the page is hidden
 await A.evaluate(()=>{window.rq=requestAnimationFrame;window.requestAnimationFrame=f=>{window.heldFrame=f;return 0;};Object.defineProperty(document,'hidden',{get:()=>window.hid,configurable:true});window.hid=true;document.dispatchEvent(new Event('visibilitychange'));});
 await sl(3500);ok('guest is told the battle is paused',await B.evaluate(()=>!$('wait').hidden));const t0=await A.evaluate(()=>G.T);await A.evaluate(()=>{window.hid=false;document.dispatchEvent(new Event('visibilitychange'));window.requestAnimationFrame=window.rq;rq(heldFrame);});await sl(1500);
 ok('battle carries on when the host returns',await B.evaluate(()=>$('wait').hidden)&&(await A.evaluate(()=>G.T))>t0&&(await A.evaluate(()=>G.T))-t0<2.5);console.log('     agree',JSON.stringify(await cmp()));
 // a third person is turned away
 const C=await phone('third');await C.goto(lk);await C.tap('#join');for(let i=0;i<20&&!/already has two/.test(await C.textContent('#joinP'));i++)await sl(300);ok('third person turned away',/already has two/.test(await C.textContent('#joinP')));await C.close();
 let seen={};for(let i=0;i<900;i++){const s=await A.evaluate(()=>({p:G.phase,w:G.wave,pl:playing,T:G.T,hang:G.drv.st,run:!!G.run,f:G.E.some(e=>e.ty==='f'&&e.m!=='go')}));for(const [k,v] of [['break',s.p==='pick'],['hang',s.hang==='hang'],['air',s.hang==='air'],['strike',s.run],['flyer',s.f],['wave2',s.w===2&&s.p==='wave'],['wave3',s.w===3&&s.p==='wave']])if(v&&!seen[k]){seen[k]=1;if(k!=='air'&&k!=='hang')await sl(500);await Promise.all([shot(A,'10-'+k+'-commander'),shot(B,'10-'+k+'-driver')]);}
   if(!s.pl)break;await sl(600);}
 console.log('     moments seen',Object.keys(seen).join(' '));await sl(1800);
 ok('both see the same result',await A.evaluate(()=>over&&!$('sEnd').hidden)&&(await A.textContent('#stats'))===(await B.textContent('#stats')));console.log('     result',await A.textContent('#endH'),'|',await A.textContent('#endP'));await shot(A,'20-end-host');await shot(B,'20-end-guest');
 await B.tap('#swapE');await sl(500);ok('seats swapped',await A.evaluate(()=>role==='D')&&await B.evaluate(()=>role==='C'));await B.tap('#again');await sl(1200);ok('guest started the next battle',await A.evaluate(()=>playing&&plays===2)&&await B.evaluate(()=>playing));
 y=await B.evaluate(()=>{clearInterval(auto);return toScr(4,0,15);});await A.evaluate(()=>clearInterval(auto));await B.tap('#bG');await B.touchscreen.tap(y.x,y.y);await sl(600);ok('guest Commander buys over the line',await A.evaluate(()=>G.O.length===1&&G.cash===0));await sl(600);await shot(B,'21-guest-commander');await shot(A,'21-host-driver');
 console.log('     relay',JSON.stringify(st));ok('no message over 600 characters',st.drop===0);ok('no errors',!errs.length);if(errs.length)console.log([...new Set(errs)].slice(0,8).join('\n'));
 await b.close();process.exit();
})().catch(e=>{console.error(e);process.exit(1);});
