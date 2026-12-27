/* ---- the lobby: hosting and joining a crew. The other menus are in 64-ui.js ---- */
var joinCode=(new URLSearchParams(location.search).get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
function showLobby(which){if(which==='lbHost')uiHostBtns();uiShow(which==='lbMain'?'lbMain':which);if(which==='lbMain')uiHomeFill();}
function lobbyRefresh(){
  var h='';
  for(var i=0;i<NET.max;i++){
    var p=players[i],here=i===0||p.remote,seat=i<NET.max,who=i===0?'You':(p.remote?(cleanName(p.nm)||'Friend'):'Bot');
    h+='<div><i class="'+(here?'on':'')+'" style="--c:'+CHEX[i]+'"></i>'+who+(seat&&!here?' <small>until a friend joins</small>':'')+'</div>';
  }
  $('lbSlots').innerHTML=h;
  if(NET.role==='host'){var o=openSeats();cgRoom(o>0);send({t:'rs',o:o});}
}
function hostRoom(n){
  NET.role='host';NET.max=n;NET.me=0;NET.code=code5();
  $('lbLink').value=shareUrl();$('lbLink').hidden=!$('lbLink').value;$('lbStat').textContent='Opening the crew room…';
  showLobby('lbHost');lobbyRefresh();
  link(NET.code,function(){$('lbStat').textContent='Anyone with the link can join, now or once you have started.';lobbyRefresh();},function(){$('lbStat').textContent='No connection to the crew server. Check your internet, or start now with bots.';});
}
/* out of any crew, everyone back to bots */
function uiLeaveCrew(){
  netClose();cgLeft();
  NET.role='solo';NET.me=0;NET.joined=false;NET.hostId=null;NET.code='';NET.max=1;
  for(var i=1;i<players.length;i++){players[i].remote=false;players[i].relayId=null;players[i].nm='';release(players[i]);}
  $('lbJoinGo').hidden=$('lbJoinGo').disabled=$('lbJoinSolo').hidden=false;$('lbJoinStat').textContent='';
}
function lobbyInit(){
  uiInit();
  $('mDuo').onclick=function(){hostRoom(2);};
  $('mTrio').onclick=function(){hostRoom(3);};
  $('lbShare').onclick=shareGame;
  $('lbLink').onclick=function(){this.select();};
  $('lbStart').onclick=function(){playLevel(uiNextLv());};
  $('lbDaily').onclick=function(){playDaily();};
  $('lbPick').onclick=function(){uiMap();};
  $('lbBack').onclick=function(){uiLeaveCrew();goHome();};
  $('lbLeave').onclick=function(){uiLeaveCrew();goHome();};
  $('lbJoinSolo').onclick=function(){uiLeaveCrew();playLevel(uiNextLv());};
  $('lbJoinGo').onclick=function(){
    netClose();
    NET.role='client';NET.code=joinCode;NET.tag=code5()+code5();NET.joined=false;
    $('lbJoinStat').textContent='Connecting…';$('lbJoinGo').disabled=true;
    NET.full=false;var ws0,giveUp=setTimeout(function(){if(NET.role==='client'&&!NET.joined&&!NET.full&&NET.ws===ws0){$('lbJoinStat').textContent='No answer from the host. Check the link, and ask them to keep the game open.';$('lbJoinGo').disabled=false;}},9000);
    link(joinCode,function(){send(hiMsg());if(hiTimer)clearInterval(hiTimer);hiTimer=setInterval(function(){if(!NET.joined)send(hiMsg());},1500);},function(){clearTimeout(giveUp);$('lbJoinStat').textContent='No connection to the crew server. Check your internet and try again.';$('lbJoinGo').disabled=false;});
    ws0=NET.ws;
  };
}

