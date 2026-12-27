/* ---------- two phones ----------
   The phone that made the link runs the battle. The other sends what it presses and gets back only what changed.
   Every enemy moves in a straight line between changes, so one short note per change is enough and both phones agree on where it is.
   Uses Heavy Carat's relay: 600 characters a message, nothing stored. Codes start OW and are 7 long, so they can't meet Heavy Carat's 5. */
var RELAY='wss://belt-relay.calhalla.workers.dev/room/',Q=new URLSearchParams(location.search);
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&Q.get('relay'))RELAY=Q.get('relay');
/* anywhere but the site or a local test there is no relay, so skip the invite and play with the stand-in */
var SOLO=!/(^|\.)khalifa\.games$|^localhost$|^127\.0\.0\.1$/.test(location.hostname);
var NET={on:false,host:true,ws:null,code:'',tag:rid(10),peer:null,ptag:'',seen:0,joined:false,off:null,last:0,tries:0,to:0};
var PH=['ready','wave','pick','won','lost'],DST=['ok','air','down','hang'],EM=['go','wall','latch','carry'],OST=['air','ground','drv','fly','set','tow'];
function rid(n){var A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',c='';while(n--)c+=A[Math.floor(Math.random()*A.length)];return c;}
function r2(v){return Math.round(v*100)/100;}
function num(v,a,b){v=+v;return isFinite(v)?OW.clamp(v,a,b):0;}
function nsend(o){var w=NET.ws;if(w&&w.readyState===1){var s=JSON.stringify(o);if(s.length<=600)try{w.send(s);}catch(e){}else console.error('message too long',o.t,s.length);}}
function pack(t,L){var a=[],n=30;L.forEach(function(q){var l=JSON.stringify(q).length+1;if(n+l>570){nsend({t:t,a:a});a=[];n=30;}a.push(q);n+=l;});if(a.length)nsend({t:t,a:a});}
function connect(){clearTimeout(NET.to);var old=NET.ws,ws;NET.ws=null;if(old){old.onclose=null;try{old.close();}catch(e){}}
  try{ws=new WebSocket(RELAY+NET.code);}catch(e){return retry();}
  NET.ws=ws;ws.onopen=function(){NET.tries=0;netState(true);if(NET.host){if(NET.peer)fullSync();else nsend({t:'here'});}else{NET.joined=false;hi();}};
  ws.onmessage=function(ev){var m;try{m=JSON.parse(ev.data);}catch(e){return;}try{onNet(m);}catch(e){console.error(e);}};
  ws.onclose=function(){if(NET.ws===ws){NET.ws=null;netState(false);retry();}};}
function retry(){NET.tries++;NET.to=setTimeout(connect,Math.min(5000,500*NET.tries));}
function hi(){nsend({t:'hi',g:NET.tag,n:trained?0:1});}
/* sharing a link sends the page to the background, where phones cut the line. Pick it up again on return. */
document.addEventListener('visibilitychange',function(){if(document.hidden){if(NET.on)nsend({t:'zz'});return;}lastF=0;if(NET.on&&(!NET.ws||NET.ws.readyState>1))connect();else if(NET.on&&!NET.host)hi();});
setInterval(function(){if(!NET.on)return;var now=performance.now();
  if(!NET.host){if(NET.joined)nsend({t:'p'});else hi();}
  else{if(NET.peer&&now-NET.seen>9000)peerGone();if(NET.peer&&!document.hidden)nsend({t:'p'});}},1500);
function peerGone(){if(!NET.peer)return;NET.peer=null;NET.ptag='';word('S','Your friend dropped out. A bot has the seat until they return.');bots={C:{},D:{}};if(G)OW.cmd(G,'D',{k:'in',x:0,z:0});seats();}
function other(r){return r==='C'?'D':'C';}
function fullSync(){nsend({t:'as',g:NET.ptag,r:other(role),on:!!playing,pl:plays});if(!G)return;nsend({t:'new'});snap();pack('o',G.O.map(encO));pack('e',G.E.map(encE));if(!playing&&over)nsend(endMsg());}
function encE(e){return [e.id,e.ty==='w'?0:1,Math.ceil(e.hp),r2(e.x),r2(e.z),r2(G.T),r2(e.vx),r2(e.vz),EM.indexOf(e.m),e.tgt,e.rd==='L'?0:1,e.lane];}
function encO(o){return [o.id,o.k==='c'?(o.ty==='g'?0:1):2,OST.indexOf(o.st),r2(o.x),r2(o.z),o.pad,r2(o.fx),r2(o.fz),r2(o.t0),r2(o.tl),o.sky?1:0];}
function snap(){var d=G.drv,r=G.run;
  nsend({t:'s',T:r2(G.T),p:[PH.indexOf(G.phase),r2(G.pt),G.wave,r2(G.wall),G.cash,r2(G.gcd),G.strikes,r2(G.scd),G.picked,G.tut],d:[r2(d.x),r2(d.z),r2(d.y),r2(d.vx),r2(d.vz),r2(d.h),Math.round(d.hp),DST.indexOf(d.st),d.car,r2(d.rcd),r2(Math.max(0,d.ram)),r2(d.tm)],w:d.tow,r:r?[r2(r.x),r2(r.z)]:0,m:[G.mark?G.mark.id:0,G.pad]});}
var snapT=0;
/* host: after each frame, say what changed */
function hostSend(now){
  var de=Object.keys(G.dE),dob=Object.keys(G.dO);
  if(NET.peer){
    if(G.gone.length)pack('g',G.gone);
    if(dob.length)pack('o',dob.map(function(i){return OW.byId(G.O,+i);}).filter(Boolean).map(encO));
    if(de.length)pack('e',de.map(function(i){return OW.byId(G.E,+i);}).filter(Boolean).map(encE));
    if(G.fx.length)pack('x',G.fx.map(function(f){return f.map(function(v){return typeof v==='number'?r2(v):v;});}));
    if(now-snapT>80){snapT=now;snap();}}
  G.dE={};G.dO={};G.gone=[];}
function endMsg(){var s=G.st;return {t:'end',w:G.phase==='won'?1:0,v:G.wave,l:Math.round(G.wall),a:[s.kills,s.scrap,s.blown,s.stolen,s.planted,s.shots,s.flung,s.got]};}
function onNet(m){var d=m.d,now=performance.now();
  if(m.t==='leave'){if(NET.host&&m.id===NET.peer)peerGone();else if(!NET.host&&m.id===NET.peer)NET.last=0;return;}
  if(m.t==='join'){if(!NET.host&&!NET.joined)hi();return;}
  if(!d||typeof d!=='object')return;
  if(NET.host){
    if(d.t==='hi'){var g=String(d.g||'').slice(0,12);if(!g)return;
      if(NET.peer&&NET.ptag!==g){nsend({t:'busy',g:g});return;}
      var fresh=!NET.peer;NET.peer=m.f;NET.ptag=g;NET.seen=now;NET.newbie=!!d.n;fullSync();
      if(fresh){word('S',playing?'Your friend has taken the '+NAME[other(role)]+' seat.':'Your friend is here.');beep(660,.12,'triangle',.2);seats();kg('joined');}
      return;}
    if(m.f!==NET.peer)return;NET.seen=now;
    if(d.t==='c'&&G&&playing){if(d.c&&typeof d.c==='object')OW.cmd(G,other(role),d.c);}
    else if(d.t==='again'){if(!playing)begin();}
    else if(d.t==='swap'){if(!playing)swap();}
    return;}
  /* ---- the guest ---- */
  if(d.t==='here'){if(!NET.joined)hi();return;}
  if(d.t==='busy'&&d.g===NET.tag&&!NET.joined){$('joinP').textContent='That battle already has two people in it.';show('sJoin');return;}
  if(d.t==='as'&&d.g===NET.tag){NET.peer=m.f;NET.joined=true;NET.last=now;plays=d.pl|0;setRole(d.r==='C'?'C':'D');
    if(d.on){if(!playing)enter();}else if(!playing&&!over)guestWait();return;}
  if(m.f!==NET.peer||!NET.joined)return;
  if(d.t==='zz'){NET.last=1;return;}
  NET.last=now;
  if(d.t==='new'){G=OW.make({});NET.off=null;clearView();}
  else if(d.t==='go'){plays=d.pl|0;setRole(d.r==='C'?'C':'D');G=OW.make({});NET.off=null;clearView();enter();}
  else if(d.t==='role'){setRole(d.r==='C'?'C':'D');if(!playing){if(over)endSeats();else guestWait();}}
  if(!G)return;var i,q,o,L=Array.isArray(d.a)?d.a:[];
  if(d.t==='s'){var T=num(d.T,0,1e5),of=T-now/1000,p=d.p,v=d.d,D=G.drv;if(NET.off===null||of>NET.off||NET.off-of>.5)NET.off=of;else NET.off-=.002;
    G.phase=PH[p[0]|0]||'ready';G.pt=num(p[1],0,99);G.wave=num(p[2],1,9);G.wall=num(p[3],0,100);G.cash=num(p[4],0,1e5);G.gcd=num(p[5],0,99);G.strikes=num(p[6],0,9);G.scd=num(p[7],0,99);G.picked=String(p[8]||'').slice(0,8);G.tut=p[9]|0;
    D.sx=num(v[0],-20,20);D.sz=num(v[1],-30,20);D.sy=num(v[2],0,30);D.svx=num(v[3],-30,30);D.svz=num(v[4],-30,30);D.sh=num(v[5],-20,20);D.hp=num(v[6],0,100);D.st=DST[v[7]|0]||'ok';D.car=v[8]|0;D.rcd=num(v[9],0,9);D.ram=num(v[10],0,1);D.tm=num(v[11],0,9);D.at=now;
    if(!D.live){D.live=1;D.x=D.sx;D.z=D.sz;}
    D.tow=(d.w||[]).slice(0,3).map(Number);G.run=d.r?{x:num(d.r[0],-20,20),z:num(d.r[1],-30,20)}:null;G.pad=d.m[1]|0;o=OW.byId(G.O,d.m[0]|0);G.mark=o?{id:o.id}:null;}
  else if(d.t==='e')L.forEach(function(q){var e=OW.byId(G.E,q[0]|0);if(!e){e={id:q[0]|0,x:num(q[3],-30,30),z:num(q[4],-40,30)};G.E.push(e);}
    e.ty=q[1]?'f':'w';e.hp=num(q[2],0,999);e.rx=num(q[3],-30,30);e.rz=num(q[4],-40,30);e.rt=num(q[5],0,1e5);e.vx=num(q[6],-20,20);e.vz=num(q[7],-20,20);e.m=EM[q[8]|0]||'go';e.tgt=q[9]|0;e.rd=q[10]?'R':'L';e.lane=q[11]|0;});
  else if(d.t==='o')L.forEach(function(q){var o=OW.byId(G.O,q[0]|0);if(!o){o={id:q[0]|0,a:0};G.O.push(o);}
    o.k=q[1]===2?'w':'c';o.ty=q[1]===0?'g':q[1]===1?'m':'w';o.st=OST[q[2]|0]||'ground';o.x=num(q[3],-20,20);o.z=num(q[4],-30,20);o.pad=q[5]|0;o.fx=num(q[6],-20,20);o.fz=num(q[7],-30,20);o.t0=num(q[8],0,1e5);o.tl=num(q[9],0,1e5);o.sky=q[10]|0;});
  else if(d.t==='g')L.forEach(function(id){G.E=G.E.filter(function(e){return e.id!==id;});G.O=G.O.filter(function(e){return e.id!==id;});});
  else if(d.t==='x')L.forEach(function(f){if(Array.isArray(f))playFx(f);});
  else if(d.t==='end'){var a=(d.a||[]).map(function(v){return num(v,0,1e5);});G.phase=d.w?'won':'lost';G.wave=num(d.v,1,9);G.wall=num(d.l,0,100);G.st={kills:a[0],scrap:a[1],blown:a[2],stolen:a[3],planted:a[4],shots:a[5],flung:a[6],got:a[7]};finish();}}
/* the guest's copy moves on its own between notes */
function guestStep(dt,now){if(NET.off===null)return;var T=NET.off+now/1000,D=G.drv,i,e;if(now-NET.last>1500)return;G.T=T;
  for(i=0;i<G.E.length;i++){e=G.E[i];var a=OW.clamp(T-e.rt,0,40),x=e.rx+e.vx*a,z=e.rz+e.vz*a,k=OW.hyp(x-e.x,z-e.z)>4?1:Math.min(1,16*dt);e.x+=(x-e.x)*k;e.z+=(z-e.z)*k;}
  G.gcd=Math.max(0,G.gcd-dt);G.pt=Math.max(0,G.pt-dt);if(D.sx===undefined)return;
  var age=Math.min(.3,(now-D.at)/1000),mine=role==='D'&&D.st==='ok',tx=D.sx+D.svx*(age+(mine?.1:0)),tz=D.sz+D.svz*(age+(mine?.1:0)),far=OW.hyp(tx-D.x,tz-D.z);
  if(mine){OW.drive(D,inp.x,inp.z,dt);D.ram=Math.max(0,D.ram-dt);}
  k=far>5?1:Math.min(1,(mine?2.6:13)*dt);D.x+=(tx-D.x)*k;D.z+=(tz-D.z)*k;D.y+=(D.sy-D.y)*Math.min(1,18*dt);if(!mine){D.vx=D.svx;D.vz=D.svz;D.h=D.sh;}}
/* a person's command: straight in on the host, over the line from a guest */
var inT=0,inL='';
function order(c){if(NET.host||!NET.on)OW.cmd(G,role,c);else{if('x' in c){c.x=r2(c.x);c.z=r2(c.z);}nsend({t:'c',c:c});}}
function sendInput(now){if(NET.host){OW.cmd(G,'D',{k:'in',x:inp.x,z:inp.z});return;}var s=r2(inp.x)+','+r2(inp.z);if(now-inT>50&&(s!==inL||now-inT>350)){inT=now;inL=s;nsend({t:'c',c:{k:'in',x:r2(inp.x),z:r2(inp.z)}});}}
