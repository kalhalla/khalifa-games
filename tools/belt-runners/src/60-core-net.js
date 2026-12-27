/* ---------- co-op ----------
   One player hosts: their device runs the whole game. Friends send what they are doing (thrust, harpoon) and receive the state
   back about fifteen times a second. Everyone with the same invitation code meets in a room on a small Cloudflare relay
   (belt-relay, a copy of the Freya (formerly Ice Princess) relay that also accepts CrazyGames). The relay only passes small messages on and keeps nothing. */
var RELAY='wss://belt-relay.calhalla.workers.dev/room/';
try{if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){var rq=new URLSearchParams(location.search).get('relay');if(rq)RELAY=rq;}}catch(_){}
var SITE='https://khalifa.games/heavy-carat/',CNAME=['orange','blue','green'],CHEX=['#ff7a3d','#4cc9f0','#7bd88f'];
var evq=[],netSnapT=0,netRockT=0,netInT=0,lastIn='',hiTimer=null;
function ME(){return players[NET.me]||players[0];}
function num(v,lo,hi){v=+v;if(!isFinite(v))return 0;return v<lo?lo:(v>hi?hi:v);}
function r2(v){return Math.round(v*100)/100;}
function code5(){var A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',c='';for(var i=0;i<5;i++)c+=A[Math.floor(Math.random()*A.length)];return c;}
function send(o){var w=NET.ws;if(w&&w.readyState===1){try{w.send(JSON.stringify(o));}catch(_){}}}
function link(code,onOpen,onFail){
  var ws,opened=false;
  try{ws=new WebSocket(RELAY+code);}catch(e){if(onFail)onFail();return;}
  NET.ws=ws;
  ws.onopen=function(){opened=true;NET.tries=0;if(onOpen)onOpen();};
  ws.onmessage=function(ev){var m;try{m=JSON.parse(ev.data);}catch(e){return;}onNet(m);};
  ws.onclose=function(){
    if(NET.ws!==ws)return;
    if(!opened&&onFail){onFail();return;}
    netRetry(code,ws);
  };
}
function netRetry(code,ws){
  NET.tries=(NET.tries||0)+1;
  if(NET.tries>6){netLost();return;}
  setTimeout(function(){
    if(NET.ws!==ws)return;
    link(code,function(){if(NET.role==='client')send(hiMsg());},function(){netRetry(code,NET.ws);});
  },1500*NET.tries);
}
function netClose(){
  var w=NET.ws;NET.ws=null;
  if(hiTimer){clearInterval(hiTimer);hiTimer=null;}
  if(w){try{w.onclose=null;w.onmessage=null;w.close();}catch(_){}}
}
/* back to the join screen with every button usable again */
function lobbyJoinReset(msg){
  netClose();
  cgLeft();
  NET.role='solo';NET.me=0;NET.joined=false;NET.lostAt=0;NET.hostId=null;NET.code='';NET.max=1;
  for(var i=1;i<players.length;i++){players[i].remote=false;players[i].relayId=null;players[i].nm='';release(players[i]);}
  $('lbJoinGo').hidden=false;$('lbJoinGo').disabled=false;$('lbJoinSolo').hidden=false;
  $('lbJoinStat').textContent=msg||'';
  state='menu';cgPlay(false);showLobby('lbJoin');
}
function netLost(){
  cgPlay(false);
  toast('Lost the connection to the crew',3);
  if(NET.role==='client')lobbyJoinReset('The connection dropped.');
}
function shareUrl(){
  if(CG.on){if(NET.code){try{var l=cgS().game.inviteLink({roomId:NET.code});if(l)return String(l);}catch(_){}}return '';}
  return SITE+(NET.code?'?join='+NET.code:'');
}
function copyLink(url){try{navigator.clipboard.writeText(url).then(function(){toast('Link copied: '+url,3);},function(){toast(url,6);});}catch(_){toast(url,6);}}
function shareGame(){
  var url=shareUrl();
  if(!url){toast('Invite link not ready yet',2);return;}
  var text=NET.code?'Come and haul a giant diamond with me in {{TITLE}}.':'{{TITLE}}: drill out a giant diamond and haul it home in almost no gravity.';
  if(navigator.share){navigator.share({title:'{{TITLE}}',text:text,url:url}).catch(function(e){if(!e||e.name!=='AbortError')copyLink(url);});return;}
  copyLink(url);
}
$('share').onclick=shareGame;
setInterval(function(){var lob=getComputedStyle($('lobby')).display!=='none';$('share').style.display=(lob||(CG.on&&!NET.code))?'none':'';$('snd').style.display=lob?'none':'';},500);
function tellP(p,text,sh,slow){
  if(p===ME()){if(text)toast(text);if(sh)shake=Math.max(shake,sh);if(slow)slowT=Math.max(slowT,slow);}
  else if(p.remote&&NET.role==='host')send({t:'m',s:players.indexOf(p),x:text,h:sh,w:slow});
}
function doFx(k,x,y,z,a,b,c){
  if(k===10){sfx('warn',x,z);burst(x,y,z,40,14,0.6,0.7,0.95,1);puffs(x,y,z,8,5,0.8,0.7,0.9,1,1.6);}
  if(k===7)boltFx(x,y,z,a,b,c);else if(k===8)boomFx(x,y,z);else if(k===9){JB.flash=camClock;sfx('ping',x,z);sfx('snap',x,z);burst(x,y,z,34,8,0.8,1,0.35,0.35);shake=Math.max(shake,0.5);}
  if(k===1){sfx('crunch',x,z);burst(x,y,z,10,6,0.6,1,0.7,0.4);puffs(x,y,z,8,3.2,1.1,wlRockTone[0],wlRockTone[1],wlRockTone[2],1.3);var me=ME();shake=Math.max(shake,0.25*Math.max(0,1-Math.hypot(x-me.pos.x,z-me.pos.z)/30));}
  else if(k===2){sfx('thump',x,z);burst(x,y,z,16,6,0.5,1,0.75,0.4);}
  else if(k===3){sfx('ping',x,z);burst(x,y,z,18,7,0.55,0.5,0.95,1);}
  else if(k===4){sfx('snap',x,z);burst(x,y,z,22,8,0.6,1,0.85,0.3);}
  else if(k===6){sfx('crunch',x,z);puffs(x,y,z,7,2.6,0.9,wlRockTone[0],wlRockTone[1],wlRockTone[2],1.2);burst(x,y,z,24,7,0.7,1,0.8,0.35);}
  else if(k===5){sfx('clang',x,z);burst(x,y,z,22,8,0.6,1,0.85,0.3);}
  if(NET.role==='host'&&evq.length<10)evq.push(k===7?[k,r2(x),r2(y),r2(z),r2(a),r2(b),r2(c)]:[k,r2(x),r2(y),r2(z)]);
}
function hiMsg(){return {t:'hi',g:NET.tag,n:CG.name,u:upList()};}
function goMsg(){return RUN.on?{t:'go',l:0,r:RUN.seed,n:RUN.n,h:RUN.hold,lm:LV.limit}:DAILY.on?{t:'go',l:lv,s:LV.seed,lm:LV.limit}:{t:'go',l:lv,lm:LV.limit};}
function openSeats(){var n=0;for(var i=1;i<NET.max;i++)if(!players[i].remote)n++;return n;}
/* tell CrazyGames which room we are in, so their own Join and Invite buttons work */
function cgRoom(open){try{var S=cgS();if(S&&NET.code&&S.game.updateRoom)S.game.updateRoom({roomId:NET.code,isJoinable:!!open,inviteParams:{roomId:NET.code}});}catch(_){}}
function cgLeft(){try{var S=cgS();if(S&&S.game.leftRoom)S.game.leftRoom();}catch(_){}}
/* someone already in the game accepts an invitation from the portal */
function joinInvite(code){
  code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
  if(code.length<4||code===NET.code)return;
  joinCode=code;lobbyJoinReset('');$('lbJoinGo').click();
}
/* the host's phone may only have blinked: hold the seat and keep knocking for twelve seconds before giving up */
function hostGone(){
  if(NET.lostAt)return;NET.lostAt=performance.now();NET.joined=false;NET.hostId=null;toast('Lost the host. Waiting for them to come back',4);
  if(hiTimer)clearInterval(hiTimer);
  hiTimer=setInterval(function(){
    if(NET.role!=='client'||NET.joined||!NET.lostAt){clearInterval(hiTimer);hiTimer=null;return;}
    if(performance.now()-NET.lostAt>12000){NET.lostAt=0;toast('The host has left',4);lobbyJoinReset('The host has left the game.');return;}
    send(hiMsg());
  },1000);
}
window.addEventListener('pagehide',function(){if(NET.role==='host')send({t:'bye'});});
function dropFriend(i){var p=players[i];p.remote=false;p.relayId=null;p.tag='';release(p);toast((p.nm||'Player '+(i+1))+' left; a bot takes over',3);p.nm='';weigh();lobbyRefresh();runVotes();runCount();}
/* friends say they are there every two seconds, whatever screen they are on. Ten seconds of silence frees the seat. */
setInterval(function(){
  if(NET.role==='client'&&NET.joined)send({t:'p'});
  else if(NET.role==='host'&&NET.ws&&NET.ws.readyState===1){var now=performance.now();for(var i=1;i<players.length;i++)if(players[i].remote&&now-(players[i].seen||0)>10000)dropFriend(i);}
},2000);
function slotOf(rid){for(var i=1;i<players.length;i++)if(players[i].remote&&players[i].relayId===rid)return i;return -1;}
/* ---- what everyone hears ---- */
function onNet(m){try{onNet1(m);}catch(_){}}
function onNet1(m){
  var d=m&&m.d,i,p;
  if(m&&m.t==='join'){if(NET.role==='client'&&!NET.joined)send(hiMsg());return;}
  if(m&&m.t==='leave'){
    if(NET.role==='host'){i=slotOf(m.id);if(i>0)dropFriend(i);}
    else if(NET.role==='client'&&m.id===NET.hostId)hostGone();
    return;
  }
  if(!d||typeof d!=='object')return;
  if(NET.role==='host'){
    if(d.t==='hi'){
      var tag=String(d.g||'').slice(0,12);i=slotOf(m.f);if(i<0&&tag)for(var qt=1;qt<players.length;qt++)if(players[qt].remote&&players[qt].tag===tag)i=qt;var fresh=i<0;
      if(i<0)for(var q=1;q<NET.max;q++)if(!players[q].remote){i=q;break;}
      if(i<0){send({t:'full',g:tag});return;}
      p=players[i];p.remote=true;p.relayId=m.f;p.tag=tag;p.seen=performance.now();p.netIn={x:0,z:0,at:0};p.nm=cleanName(d.n);p.up=upFrom(d.u);
      send({t:'as',g:tag,s:i,mx:NET.max,hn:CG.name});
      if(fresh){weigh();if(state==='play')send(goMsg());toast((p.nm||'Player '+(i+1))+' ('+CNAME[i]+') joined',3);}
      lobbyRefresh();
    }else{
      i=slotOf(m.f);if(i<1)return;p=players[i];p.seen=performance.now();
      if(d.t==='i'){p.netIn={x:num(d.x,-1,1),z:num(d.z,-1,1),at:performance.now()};}
      else if(d.t==='f'&&state==='play'&&p.respawn<=0)fireAt(p,num(d.x,-300,300),num(d.z,-300,300));
      else if(d.t==='r')release(p);
      else if(d.t==='rv')runVoted(i,num(d.v,1,2)|0);
      else if(d.t==='a')doAct(p,String(d.k||'').slice(0,1),num(d.i,0,20)|0,num(d.x,-300,300),num(d.z,-300,300));
    }
    return;
  }
  if(NET.role!=='client')return;
  if(d.t==='as'){
    if(d.g!==NET.tag)return;
    if(NET.joined){NET.me=num(d.s,0,2)|0;NET.hostId=m.f;return;}
    var back=NET.lostAt;NET.lostAt=0;
    NET.me=num(d.s,0,2)|0;NET.joined=true;NET.hostId=m.f;
    if(hiTimer){clearInterval(hiTimer);hiTimer=null;}
    var hn=cleanName(d.hn);
    $('lbJoinStat').innerHTML='You are the <b style="color:'+CHEX[NET.me]+'">'+CNAME[NET.me]+'</b> miner'+(hn?' on '+hn+'\'s crew':'')+'. Waiting for the host to start the shift.';
    cgRoom(false);
    $('lbJoinGo').hidden=true;$('lbJoinSolo').hidden=true;
    return;
  }
  if(d.t==='full'&&d.g===NET.tag&&!NET.joined){NET.full=true;if(hiTimer){clearInterval(hiTimer);hiTimer=null;}$('lbJoinStat').textContent='That game is full.';$('lbJoinGo').disabled=false;return;}
  if(m.f!==NET.hostId)return;
  if(d.t==='go'&&d.r){DAILY.on=false;lv=0;RUN.on=true;RUN.seed=num(d.r,1,1e8)|0;RUN.n=num(d.n,0,500)|0;RUN.hold=num(d.h,0,1e8);reset();LV.limit=num(d.lm,0,600);}
  else if(d.t==='rt'&&Array.isArray(d.v)){if(RUN.view==='pick'){for(i=0;i<3;i++)RUN.vote[i]=num(d.v[i],0,2)|0;runVotes();}}
  else if(d.t==='rd'){if(RUN.on&&RUN.view==='pick')runDecided(num(d.r,1,2)|0,!!d.c);}
  else if(d.t==='go'){RUN.on=false;var sd0=num(d.s,0,99999999)|0;if(sd0>20000000){DAILY.on=true;DAILY.lv=genDaily(sd0);}else{DAILY.on=false;lv=Math.max(0,Math.min(LEVELS.length-1,d.l|0));}reset();LV.limit=num(d.lm,0,600);}
  else if(d.t==='bye'){toast('The host has left',4);lobbyJoinReset('The host has left the game.');}
  else if(d.t==='rs')cgRoom(num(d.o,0,3)>0);
  else if(d.t==='end'){
    cgPlay(false);
    t=num(d.tm,0,999);if(d.w){D.pos.x=SH.x;D.pos.z=SH.z;}
    if(RUN.on&&d.w)RUN.val=num(d.v,0,1e8);
    settle(!!d.w,String(d.m||'').slice(0,160));
  }
  else if(d.t==='s'&&state==='play')applySnap(d);
  else if(d.t==='k'&&state==='play')applyRocks(d);
  else if(d.t==='v'&&d.e){for(i=0;i<d.e.length&&i<12;i++){var ev=d.e[i];if(!Array.isArray(ev))continue;doFx(ev[0]|0,num(ev[1],-300,300),num(ev[2],-300,300),num(ev[3],-300,300),num(ev[4],-300,300),num(ev[5],-300,300),num(ev[6],-300,300));}}
  else if(d.t==='e')jobRecv(d);
  else if(d.t==='m'&&(d.s|0)===NET.me){if(d.x)toast(String(d.x).slice(0,60));shake=Math.max(shake,num(d.h,0,2));slowT=Math.max(slowT,num(d.w,0,0.5));}
}
/* ---- the host's side: what it says ---- */
function hostTick(now){
  if(!NET.ws)return;
  if(now-netSnapT>=66){
    netSnapT=now;
    var P=[];
    for(var i=0;i<players.length;i++){
      var p=players[i],o=p.rope,rp=null;
      if(o&&p.respawn<=0)rp=o.type==='p'?[p.rid,2,o.pi,0,1]:o.type==='d'?[p.rid,0,r2(o.ox),r2(o.oz),r2(o.rest)]:[p.rid,1,r2(o.ax),r2(o.az),r2(o.rest)];
      P.push([r2(p.pos.x),r2(p.pos.z),r2(p.vel.x),r2(p.vel.z),Math.round(p.input.x*10)/10,Math.round(p.input.z*10)/10,(p.thrusting?1:0)|(p.respawn>0?2:0)|(p.drill>=0?4+8*p.drill:0)|(p.tum>0?64:0)|(p.weak>0?128:0)|(p.ghost&&p.respawn>0?256:0),rp]);
    }
    send({t:'s',ti:Math.round(t*10)/10,p:P,q:[r2(D.pos.x),r2(D.pos.z),r2(D.vel.x),r2(D.vel.z),r2(D.ang),r2(D.av),D.falling?1:0,r2(D.fall),D.onD||0,D.lock?SEAM.map(function(q){return Math.round(q.pr*100);}):0,JB.site],h:[r2(SH.x),r2(SH.z),r2(SH.ang),r2(SH.vx),r2(SH.vz),r2(SH.av)]});
  }
  if(now-netRockT>=120){
    netRockT=now;
    var A=[];
    for(var j=0;j<inc.length;j++){var e=inc[j];if(e.on)A.push([j,r2(e.x),r2(e.y),r2(e.z),r2(e.vx),r2(e.vy),r2(e.vz),r2(e.r)]);}
    for(var c=0;c<A.length;c+=6)send({t:'k',a:A.slice(c,c+6)});
  }
  jobSend(now);
  if(evq.length){send({t:'v',e:evq});evq=[];}
}
/* ---- a friend's side: what it does with it ---- */
function applySnap(d){
  var now=performance.now(),i,p,q,P=d.p;
  if(!P||!d.q)return;
  t=num(d.ti,0,9999);
  for(i=0;i<players.length&&i<P.length;i++){
    p=players[i];q=P[i];if(!Array.isArray(q))continue;
    var x=num(q[0],-500,500),z=num(q[1],-500,500);
    if(!p.nat||Math.hypot(x-p.pos.x,z-p.pos.z)>6){p.pos.x=x;p.pos.z=z;}
    p.nx=x;p.nz=z;p.nvx=num(q[2],-50,50);p.nvz=num(q[3],-50,50);p.nat=now;
    p.input.x=num(q[4],-1,1);p.input.z=num(q[5],-1,1);
    var fl=q[6]|0;p.thrusting=!!(fl&1);p.respawn=(fl&2)?1:0;p.g.visible=!(fl&2);p.drill=(fl&4)?(fl>>3)&7:-1;p.tum=(fl&64)?1:0;p.weak=(fl&128)?1:0;p.ghost=(fl&256)?1:0;
    var rp=q[7];
    if(!rp)p.rope=null;
    else{
      if(!p.rope||p.rope.rid!==rp[0]){
        var ty=rp[1]===2?'p':rp[1]?'s':'d',a=num(rp[2],-500,500),b=num(rp[3],-500,500);
        p.rope=ty==='p'?{type:'p',pi:num(rp[2],0,2)|0,rest:1,t0:t,dur:0.15,puffed:false,rid:rp[0]}:ty==='d'?{type:'d',ox:a,oz:b,rest:0,t0:t,dur:0.1,puffed:false,rid:rp[0]}:{type:'s',ax:a,az:b,rest:0,t0:t,dur:0.1,puffed:false,rid:rp[0]};
      }
      if(p.rope.type==='s'){p.rope.ax=num(rp[2],-500,500);p.rope.az=num(rp[3],-500,500);}
      p.rope.rest=num(rp[4],0,60);
    }
  }
  q=d.q;
  var dx=num(q[0],-500,500),dz=num(q[1],-500,500);
  if(!D.nat||Math.hypot(dx-D.pos.x,dz-D.pos.z)>6){D.pos.x=dx;D.pos.z=dz;D.ang=num(q[4],-1e4,1e4);}
  D.nx=dx;D.nz=dz;D.nvx=num(q[2],-50,50);D.nvz=num(q[3],-50,50);D.nang=num(q[4],-1e4,1e4);D.av=num(q[5],-50,50);D.nat=now;
  D.falling=!!q[6];D.fall=num(q[7],0,10);D.onD=num(q[8],0,3)|0;
  if(Array.isArray(q[9])){for(i=0;i<SEAM.length&&i<q[9].length;i++)SEAM[i].pr=num(q[9][i],0,100)/100;}
  else if(D.lock){takeSite(num(q[10],0,1)|0);D.lock=false;for(i=0;i<SEAM.length;i++)SEAM[i].pr=1;freeFx();}
  var h=d.h;
  if(h&&h.length>=6){
    SH.nx=num(h[0],-500,500);SH.nz=num(h[1],-500,500);SH.nang=num(h[2],-7,7);SH.nvx=num(h[3],-50,50);SH.nvz=num(h[4],-50,50);SH.nav=num(h[5],-20,20);
    if(!SH.nat||Math.hypot(SH.nx-SH.x,SH.nz-SH.z)>6){SH.x=SH.nx;SH.z=SH.nz;SH.ang=SH.nang;}
    SH.nat=now;
  }
}
function applyRocks(d){
  var now=performance.now(),a=d.a,k,q,e;
  if(!a)return;
  for(k=0;k<a.length&&k<8;k++){
    q=a[k];if(!Array.isArray(q))continue;e=inc[q[0]|0];if(!e)continue;
    var was=e.on;
    e.x=num(q[1],-500,500);e.y=num(q[2],-500,500);e.z=num(q[3],-500,500);e.vx=num(q[4],-60,60);e.vy=num(q[5],-60,60);e.vz=num(q[6],-60,60);
    e.r=num(q[7],0.1,6)||1;e.mass=e.r*e.r*e.r*4;e.frag=false;e.seen=now;
    if(!was)showInc(e);else e.m.scale.set(e.r,e.r*e.yf,e.r);
  }
}
function netSmooth(dt){
  var now=performance.now(),i,p,k=Math.min(1,14*dt);
  for(i=0;i<players.length;i++){
    p=players[i];if(!p.nat)continue;
    var a=Math.min(0.15,(now-p.nat)/1000);
    p.pos.x+=(p.nx+p.nvx*a-p.pos.x)*k;p.pos.z+=(p.nz+p.nvz*a-p.pos.z)*k;p.vel.x=p.nvx;p.vel.z=p.nvz;
  }
  if(D.nat){
    var a2=Math.min(0.15,(now-D.nat)/1000);
    D.pos.x+=(D.nx+D.nvx*a2-D.pos.x)*k;D.pos.z+=(D.nz+D.nvz*a2-D.pos.z)*k;D.vel.x=D.nvx;D.vel.z=D.nvz;D.ang+=(D.nang+D.av*a2-D.ang)*k;
  }
  if(SH.nat){
    var a3=Math.min(0.15,(now-SH.nat)/1000),dang=SH.nang+SH.nav*a3-SH.ang;
    dang-=Math.round(dang/(Math.PI*2))*Math.PI*2;
    SH.x+=(SH.nx+SH.nvx*a3-SH.x)*k;SH.z+=(SH.nz+SH.nvz*a3-SH.z)*k;SH.ang+=dang*k;
  }
  moveInc(dt);jobSmooth(dt);
  for(i=0;i<inc.length;i++)if(inc[i].on&&now-inc[i].seen>450)killInc(inc[i]);
}
function clientTick(now){
  if(now-netInT<50)return;
  netInT=now;
  var r=readInput(),s=r2(r.x)+','+r2(r.z);
  if(s!==lastIn||now-(clientTick.last||0)>400){lastIn=s;clientTick.last=now;send({t:'i',x:r2(r.x),z:r2(r.z)});}
}
