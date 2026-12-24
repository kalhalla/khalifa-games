/* ---------- menus ----------
   The game calls these five; everything else in this file is private to the menus. */
function stars(n){return '★★★'.slice(0,n)+'☆☆☆'.slice(0,3-n);}
function showMenu(title,body,btn,act){$('pTitle').textContent=title;$('pBody').innerHTML=body;$('go').textContent=btn;$('go').disabled=!act;$('go').onclick=act;$('stars').textContent=SAVE.cr+' credits';$('alt').hidden=NET.role==='client';$('alt').textContent='Home';$('alt').onclick=goHome;$('panel').style.display='flex';$('lobby').style.display='none';}
function uiHide(){$('panel').style.display='none';$('lobby').style.display='none';}
function uiHome(){showLobby('lbMain');}
function uiPause(on){if(on)showMenu('Paused','','Carry on',function(){setPause(false);});else uiHide();}
function uiResult(R){showMenu(R.win?'Delivered!':'Lost to space',R.win?R.t+' s '+stars(R.stars)+' +'+R.pay.total+' credits':R.msg,R.client?'Waiting for the host':(R.win&&!R.daily&&!R.last?'Next level':'Try again'),R.client?null:(R.win&&!R.daily&&!R.last?nextLevel:retry));}

