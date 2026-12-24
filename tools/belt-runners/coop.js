// three pages through a local relay with the live relay's rules. node coop.js [level=3]
const {start,BOTS,sleep}=require('./kit');let WS;for(const p of ['ws','/opt/npm-tools/node_modules/ws'])try{WS=require(p);break;}catch(e){}
const L=+process.argv[2]||3,rooms={};let mx=0,drop=0,srv=new WS.WebSocketServer({port:0});
srv.on('connection',(ws,q)=>{const R=rooms[q.url]=rooms[q.url]||new Set(),id=Math.random().toString(16).slice(2,10),cast=m=>R.forEach(o=>{if(o!==ws&&o.readyState===1)o.send(m);});R.add(ws);cast(JSON.stringify({t:'join',id}));ws.on('message',m=>{m=''+m;mx=Math.max(mx,m.length);if(m.length>600||!'[{'.includes(m[0])){drop++;return;}cast('{"f":"'+id+'","d":'+m+'}');});ws.on('close',()=>{R.delete(ws);cast(JSON.stringify({t:'leave',id}));});});
const AI=`readInput=function(){var p=ME();if(t<1||state!=='play')return V(0,0);p.slot=[0,1,-1][NET.me];var a=fireAt;if(NET.role==='client')fireAt=function(q,x,z){p.fireCd=1;humanFire(x,z);};var sd=LV.distract;LV.distract=0;p.distract=0;var v=hazAvoid(p,botInput(p,FIXED));LV.distract=sd;fireAt=a;if(NET.role==='client'&&p.fireCd>0)p.fireCd-=0.05;return v;};1`;
(async()=>{const k=await start(),r='relay=ws://localhost:'+srv.address().port+'/room/',o={w:160,h:240,live:true,save:{unlocked:14,stars:[],tut:1}};
const h=await k.open({...o,q:'?'+r});await h.d('hostRoom(3);1');const code=await h.d('NET.code');await sleep(400);const cs=[];
for(let i=0;i<2;i++){const c=await k.open({...o,q:'?'+r+'&join='+code});await c.d("$('lbJoinGo').click();1");await c.waitForFunction(()=>__dbg('NET.joined'));cs.push(c);}
for(const p of [h,...cs])await p.d(AI);
for(const go of [`playLevel(${L-1})`,'playDaily()']){await h.d(go+';1');await sleep(1200);console.log(go,'| friends see',await Promise.all(cs.map(c=>c.d("state+' '+LV.n+' miner '+(NET.me+1)"))),'| weight',await h.d('D.m'));let freed=0;
 for(let i=0;i<900&&await h.d('state')==='play';i++){if(!freed&&!(await h.d('D.lock'))){await sleep(250);freed=1;console.log(' free on host; on friends:',await Promise.all(cs.map(c=>c.d('!D.lock'))));}await sleep(150);}await sleep(500);
 console.log(' host',await h.d("state+' '+t.toFixed(1)+'s'"),'| friends',await Promise.all(cs.map(c=>c.d("state+' '+lastR.t+'s +'+lastR.pay.total"))));}
await cs[0].close();await sleep(400);console.log('after one leaves: open seats',await h.d('openSeats()'),'| largest message',mx,'(limit 600) dropped',drop,'| errors',k.errs.length);await k.close();srv.close();process.exit();})();
