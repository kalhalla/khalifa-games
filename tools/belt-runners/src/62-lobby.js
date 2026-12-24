/* ---- the lobby ---- */
var joinCode=(new URLSearchParams(location.search).get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
function showLobby(which){['lbMain','lbHost','lbJoin'].forEach(function(id){$(id).hidden=(id!==which);});$('lobby').style.display='flex';$('panel').style.display='none';}
function lobbyRefresh(){
  var h='';
  for(var i=0;i<3;i++){
    var who=i===0?'You':(i<NET.max?(players[i].remote?(players[i].nm||'Friend'):'Waiting for a friend'):'Bot');
    h+='<div><i style="background:'+CHEX[i]+(i<NET.max&&i>0&&!players[i].remote?';opacity:.35':'')+'"></i>Miner '+(i+1)+' ('+CNAME[i]+'): '+who+(i>0&&i<NET.max&&!players[i].remote?' (a bot until they join)':'')+'</div>';
  }
  $('lbSlots').innerHTML=h;
  if(NET.role==='host'){var o=openSeats();cgRoom(o>0);send({t:'rs',o:o});}
}
function hostRoom(n){
  NET.role='host';NET.max=n;NET.me=0;NET.code=code5();
  $('lbLink').value=shareUrl();$('lbStat').textContent='Connecting to the crew room…';
  $('lbDaily').hidden=SAVE.unlocked<1;$('lbDaily').textContent='Start today\'s daily contract: '+genDaily(dayKey(0)).n;
  showLobby('lbHost');lobbyRefresh();
  link(NET.code,function(){$('lbStat').textContent='Ready. Friends can join now, or after you start. Empty seats are filled by bots. Each friend makes the diamond heavier.';lobbyRefresh();},function(){$('lbStat').textContent='Could not reach the co-op server. Check your connection. You can still start and play with bots.';});
}
function lobbyInit(){
  $('mSolo').onclick=function(){NET.role='solo';playLevel(Math.min(SAVE.unlocked,LEVELS.length-1));};
  $('mDuo').onclick=function(){hostRoom(2);};
  $('mTrio').onclick=function(){hostRoom(3);};
  $('lbShare').onclick=shareGame;
  $('lbStart').onclick=function(){playLevel(Math.min(SAVE.unlocked,LEVELS.length-1));};
  $('lbDaily').onclick=function(){playDaily();};
  $('lbBack').onclick=function(){netClose();cgLeft();NET.role='solo';NET.code='';NET.max=1;for(var i=1;i<3;i++){players[i].remote=false;players[i].relayId=null;players[i].nm='';}showLobby('lbMain');};
  $('lbJoinSolo').onclick=function(){netClose();cgLeft();NET.role='solo';NET.code='';playLevel(Math.min(SAVE.unlocked,LEVELS.length-1));};
  $('lbJoinGo').onclick=function(){
    netClose();
    NET.role='client';NET.code=joinCode;NET.tag=code5()+code5();NET.joined=false;
    $('lbJoinStat').textContent='Connecting…';$('lbJoinGo').disabled=true;
    var giveUp=setTimeout(function(){if(!NET.joined){$('lbJoinStat').textContent='No answer from the host. Check the link, and ask them to keep the game open.';$('lbJoinGo').disabled=false;}},9000);
    link(joinCode,function(){send(hiMsg());if(hiTimer)clearInterval(hiTimer);hiTimer=setInterval(function(){if(!NET.joined)send(hiMsg());},1500);},function(){clearTimeout(giveUp);$('lbJoinStat').textContent='Could not reach the co-op server. Check your connection and try again.';$('lbJoinGo').disabled=false;});
  };
}

