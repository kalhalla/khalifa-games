/* ---------- menus ----------
   The game calls uiHide, uiHome, uiPause and uiResult; the coach calls uiTick once a frame; the lobby calls uiInit once.
   Every view is a .view inside #lobby, and one is shown at a time. The button marked data-go is the one Enter or Space presses. */
var UIV={cur:'',back:'',at:0,sel:0,timers:[],ox:0,oy:0,tx:0,ty:0,haul0:0,seen:{},crT:null};
function uiEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';';});}
function uiIcon(n,c){return '<svg class="i'+(c?' '+c:'')+'" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}
function uiStars(n){return '<span class="st" role="img" aria-label="'+n+' of 3 stars">'+uiIcon('star',n<1?'off':'')+uiIcon('star',n<2?'off':'')+uiIcon('star',n<3?'off':'')+'</span>';}
function uiSecs(v){return (+v).toFixed(1)+' s';}
/* use the richer sounds when the audio file has them */
function uiNoise(n,alt){sfx(SFX[n]?n:alt);}
function uiWait(ms,f){UIV.timers.push(setTimeout(f,ms));}
function uiStop(){UIV.timers.forEach(clearTimeout);UIV.timers=[];if(UIV.crT){cancelAnimationFrame(UIV.crT);UIV.crT=null;}}
/* the level the big button plays: the next new one, then any without three stars */
function uiNextLv(){
  if(JOBTEST)return Math.min(SAVE.unlocked,JOBTEST-1);
  if(SAVE.unlocked<LEVELS.length)return SAVE.unlocked;
  for(var i=0;i<LEVELS.length;i++)if((SAVE.stars[i]|0)<3)return i;
  return LEVELS.length-1;
}
function uiShow(id){
  var i,v=document.querySelectorAll('#lobby .view');
  if(UIV.cur==='vRes'&&id!=='vRes')uiStop();
  for(i=0;i<v.length;i++)v[i].hidden=v[i].id!==id;
  $('lobby').style.display=id?'block':'none';document.body.classList.toggle('menu',!!id);
  UIV.cur=id;UIV.at=performance.now();if(id){$(id).scrollTop=0;if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();}
  uiAim();
}
/* slide the picture so that the diamond or the ship sits in the part a docked menu leaves free */
function uiAim(){
  var w=window.innerWidth,h=window.innerHeight,c=UIV.cur,box;
  UIV.tx=UIV.ty=0;if(!c||c==='vMap'||c==='vShop')return;
  box=$(c).querySelector('.stack,.sheet');if(!box)return;var r=box.getBoundingClientRect();
  if(w>=h)UIV.tx=-(r.right)/2/w;else UIV.ty=(h-r.top)/2/h*(c==='lbMain'?0.55:0.9);
}
function uiHide(){uiStop();uiShow('');}
function uiGoBack(){
  var b=UIV.back;
  if(UIV.cur==='vMap'&&NET.role==='host'&&b==='lbHost'){showLobby('lbHost');return;}
  if(UIV.cur==='vShop'&&b==='vRun'){uiShow('vRun');return;}
  if(UIV.cur==='vShop'&&b==='vRes'&&lastR){uiShow('vRes');uiStarsNow(lastR);$('rCr').textContent=SAVE.cr;uiOffer();return;}
  if(UIV.cur==='vPause'){setPause(false);return;}
  uiHome();
}

/* ---- home ---- */
function uiHome(){if(NET.role==='host'){showLobby('lbHost');lobbyRefresh();}else showLobby('lbMain');}
function uiReady(){var n=0;UPG.forEach(function(u){var c=upCost(u.id);if(c&&c<=SAVE.cr)n++;});return n;}
function uiHomeFill(){
  var i=uiNextLv(),n=0,k=uiReady(),all=SAVE.unlocked>=LEVELS.length,st=dailyStreak(),db=dailyBest();
  SAVE.stars.forEach(function(s){n+=s|0;});
  $('hPlayT').innerHTML='Start a run<small>'+(SAVE.run?'Your best: '+gbp(SAVE.run.v):'How long will you push your luck?')+'</small>';
  $('hMapS').textContent=n+' of '+LEVELS.length*3+' stars';
  $('hShopS').textContent=k?(k===1?'1 upgrade':k+' upgrades')+' ready':SAVE.cr+' credits';$('hShop').classList.toggle('hot',k>0);
  $('hDay').disabled=SAVE.unlocked<1;$('hDay').hidden=!!JOBTEST;
  $('hDayS').textContent=SAVE.unlocked<1?'Opens after level 1':db?'Best today '+uiSecs(db):st?st+'-day streak: keep it going':genDaily(dayKey(0)).n;
  $('hDay').classList.toggle('hot',SAVE.unlocked>0&&!db&&st>0);
  $('hShare').hidden=!!CG.on||document.documentElement.className==='cg';
  uiSound();
}
function uiSound(){
  var off=!!(SND.muted||SND.cgMute);document.body.classList.toggle('muted',off);
  $('hSnd').innerHTML=uiIcon(off?'mute':'snd')+(off?'Sound off':'Sound on');
  $('pSnd').lastElementChild.textContent=off?'Off':'On';$('pSnd').setAttribute('aria-pressed',!off);
  $('pMus').lastElementChild.textContent=SND.musicOff?'Off':'On';$('pMus').setAttribute('aria-pressed',!SND.musicOff);
}
function uiMusic(){SND.musicOff=!SND.musicOff;SAVE.set=SAVE.set||{};SAVE.set.musicOff=SND.musicOff?1:0;persist();sndApply();uiSound();}

/* ---- level map ---- */
function uiMap(){
  UIV.back=UIV.cur;UIV.sel=uiNextLv();var h='',s,i,n=0;
  SAVE.stars.forEach(function(q){n+=q|0;});$('mapStars').innerHTML=uiIcon('star')+n+' / '+LEVELS.length*3;
  for(s=0;s<SECTORS.length;s++){
    h+='<div class="sec"><h3>'+uiEsc(SECTORS[s].n)+(SECTORS[s].d?'<small>'+uiEsc(SECTORS[s].d)+'</small>':'')+'</h3><div class="lvs">';
    for(i=0;i<LEVELS.length;i++){
      if((LEVELS[i].sec||0)!==s)continue;
      var open=isOpen(i),done=SAVE.unlocked>i;
      h+='<button type="button" class="lv'+(done?' done':open?' next':' shut')+'" data-lv="'+i+'"'+(open?'':' disabled')+' aria-label="Level '+(i+1)+', '+uiEsc(LEVELS[i].n)+(open?'':', locked')+'"><b>'+(i+1)+'</b>'+
        (done?uiStars(SAVE.stars[i]|0)+'<small>'+(SAVE.best[i]?uiSecs(SAVE.best[i]):'')+'</small>':open?'<small>Next up</small>':uiIcon('lock'))+'</button>';
    }
    h+='</div></div>';
  }
  $('mapSecs').innerHTML=h;uiShow('vMap');uiPick(UIV.sel);
  var el=$('mapSecs').querySelector('[data-lv="'+UIV.sel+'"]');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});
}
function uiPick(i){
  UIV.sel=i;var L=LEVELS[i],b=SAVE.best[i],q=$('mapSecs').querySelectorAll('.lv');
  for(var k=0;k<q.length;k++)q[k].setAttribute('aria-pressed',+q[k].dataset.lv===i);
  $('mapN').textContent=L.n;
  $('mapD').textContent='Three stars: under '+L.par+' s. '+(b?'Your best: '+uiSecs(b)+'.':L.limit?'You have '+L.limit+' s.':'No time limit.');
  $('mapGo').innerHTML='<span>Play level '+(i+1)+'</span>'+uiIcon('play');
}

/* ---- workshop ---- */
function uiBuy(id){
  if(!buy(id))return false;
  uiNoise('buy','attach');
  /* a guest's upgrades live on the host's device: tell it straight away */
  if(NET.role==='client'&&NET.joined)send(hiMsg());
  return true;
}
function uiShop(got){
  if(UIV.cur!=='vShop'){UIV.back=UIV.cur;uiShow('vShop');}
  $('shopCr').textContent=SAVE.cr;
  $('shopUps').innerHTML=UPG.map(function(u){
    var l=SAVE.up[u.id]|0,c=upCost(u.id),p='',k;for(k=0;k<u.cost.length;k++)p+='<i class="'+(k<l?'on':'')+'"></i>';
    return '<div class="up'+(got===u.id?' got':'')+'">'+uiIcon(u.id)+'<div><b>'+uiEsc(u.n)+'</b><span class="pips" role="img" aria-label="'+l+' of '+u.cost.length+'">'+p+'</span><small>'+uiEsc(u.d)+'</small></div>'+
      '<button type="button" class="buy" data-buy="'+u.id+'"'+(c&&c<=SAVE.cr?'':' disabled')+' aria-label="'+(c?'Buy '+uiEsc(u.n)+' for '+c+' credits':uiEsc(u.n)+' is full')+'">'+(c?uiIcon('cr')+c:'Full')+'</button></div>';
  }).join('');
}

/* ---- daily contract ---- */
function uiDaily(){
  UIV.back=UIV.cur;var L=genDaily(dayKey(0)),b=dailyBest(),s=dailyStreak();
  $('dayN').textContent=L.n;$('dayD').textContent=L.hint;
  $('dayF').innerHTML=[['Clock',L.limit+' s'],['Seams',L.seams],['Ship',L.sd+' m'],['Three stars',L.par+' s']].map(function(f){return '<div><dt>'+f[0]+'</dt><dd>'+f[1]+'</dd></div>';}).join('');
  $('dayS').textContent=b?'Your best today is '+uiSecs(b)+'. That makes '+(s>1?s+' days in a row.':'day one of a streak. Come back tomorrow.'):s?'You are on a '+s+'-day streak. Deliver today to make it '+(s+1)+'.':'Deliver today, then come back tomorrow to start a streak.';
  $('dayGo').firstElementChild.textContent=b?'Beat your time':'Start contract';
  uiShow('vDay');
}
function uiHostBtns(){
  $('lbStart').innerHTML='<span>Start a run<small>Everyone shares the haul</small></span>'+uiIcon('play');
  $('lbDaily').hidden=$('lbDailyRow').hidden=!!JOBTEST||SAVE.unlocked<1;$('lbDaily').textContent='Daily contract: '+genDaily(dayKey(0)).n;
}

/* ---- pause ---- */
function uiPause(on){
  if(!on){uiHide();return;}
  $('pauseS').textContent=(RUN.on?'Asteroid '+(RUN.n+1)+': ':DAILY.on?'Daily contract: ':'Level '+(playLv+1)+': ')+LV.n;$('pRetry').textContent=RUN.on?'New run':'Restart';uiSound();uiShow('vPause');
}

/* ---- result ---- */
function uiAdvice(R){
  if(/smashed/.test(R.msg))return R.msg;
  if(/time ran out/i.test(R.msg)){
    if(D.lock)return drillPct()<0.5?'Get to a seam sooner, and keep pushing straight into the rock.':'So close to breaking it out. Steer against the bucking and the drill stays on.';
    return D.onD?'Fly out ahead of the diamond, straight at the ship, and it will follow.':'Harpoon the diamond as it bursts out, while it is already moving.';
  }
  return 'The diamond drifted into deep space. Stay hooked, and pull back before it gets away.';
}
function uiStarsNow(R){for(var i=0,s=$('rStars').children;i<s.length;i++)s[i].className=i<R.stars?'in':'';}
/* the upgrade to put in front of the player: the least-built one they can afford, or else the cheapest to save for */
function uiOfferId(){
  var b=null,bc=1e9;
  UPG.forEach(function(u){
    if(u.id==='crew'&&(NET.role==='client'||people()>2))return;
    var c=upCost(u.id);if(c&&c<bc){bc=c;b=u;}
  });
  return b;
}
function uiOffer(got){
  var u=uiOfferId(),e=$('rUp'),c,l;e.hidden=!u;if(!u)return;
  c=upCost(u.id);l=(SAVE.up[u.id]|0)+1;
  if(c<=SAVE.cr)e.innerHTML=uiIcon(u.id)+'<div><b>'+uiEsc(u.n)+' '+l+'</b><small>'+uiEsc(u.d)+'</small></div><button type="button" class="buy" data-buy="'+u.id+'" aria-label="Buy for '+c+' credits">'+uiIcon('cr')+c+'</button>';
  else e.innerHTML=uiIcon(u.id)+'<div><b>'+uiEsc(u.n)+' '+l+'</b><div class="save"><i style="width:'+Math.round(100*SAVE.cr/c)+'%"></i></div></div><small>'+(c-SAVE.cr)+' credits to go</small>';
  e.classList.remove('got');if(got){void e.offsetWidth;e.classList.add('got');}
}
function uiCount(from,to){
  var e=$('rCr'),t0=performance.now(),d=CALM?1:700;
  (function f(){var k=Math.min(1,(performance.now()-t0)/d);e.textContent=Math.round(from+(to-from)*k*(2-k));UIV.crT=k<1?requestAnimationFrame(f):null;})();
}
function uiResult(R){
  var g=$('go'),host=NET.role==='host',nx,i,h='',P=R.pay,step=CALM?0:300;
  uiStop();UIV.back='';
  $('rTitle').textContent=R.win?'Delivered':/time ran out/i.test(R.msg)?'Out of time':/smashed/.test(R.msg)?'Smashed':'Lost to space';
  $('rSub').textContent=R.win?(R.daily?'Daily contract: ':'Level '+(R.lv+1)+': ')+R.name:uiAdvice(R);
  $('rStars').hidden=!R.win;$('rTimes').hidden=!R.win;
  if(R.win){
    for(i=0;i<3;i++)h+='<span>'+uiIcon('star')+uiIcon('star','f')+'</span>';
    $('rStars').innerHTML=h;$('rStars').setAttribute('aria-label',R.stars+' of 3 stars');
    var goal=R.stars>=2?[3,R.par]:[2,R.par2];
    $('rTimes').innerHTML='<div><dt>Your time</dt><dd>'+uiSecs(R.t)+'</dd></div>'+
      '<div><dt>'+(goal[0]===3?'Three':'Two')+' stars</dt><dd>'+goal[1]+' s</dd></div>'+
      (R.record?'<div class="rec"><dt>Record</dt><dd>New best!</dd></div>':'<div><dt>'+(R.daily?'Best today':'Your best')+'</dt><dd>'+uiSecs(R.best)+'</dd></div>');
  }
  $('rPayD').textContent=R.win?'Delivery '+P.base+', stars '+P.stars+(P.first?', first time '+P.first:'')+(P.bonus?', bonus '+P.bonus:'')+(R.daily&&R.streak>1?'. '+R.streak+' days in a row':''):'Salvage pay +'+P.total+(P.total>6?' for freeing the diamond':'');
  $('rCr').textContent=SAVE.cr-P.total;uiOffer();
  /* one dominant button: onwards after a win, again after a loss */
  var again=!R.win,label;
  if(R.client){label='Waiting for the host';nx=null;}
  else if(again){label='Try again';nx=retry;}
  else if(R.daily){i=uiNextLv();label='Play level '+(i+1);nx=function(){playLevel(uiNextLv());};}
  else if(R.last&&JOBTEST){label='That was the test. Pick a level';nx=uiMap;}
  else if(R.last){label=R.stars<3?'Go for three stars':'See every level';nx=R.stars<3?retry:uiMap;}
  else{label='Next level<small>'+uiEsc(LEVELS[R.lv+1].n)+'</small>';nx=nextLevel;}
  g.innerHTML='<span>'+label+'</span>'+(nx?uiIcon('play'):'');g.disabled=!nx;g.onclick=nx;
  $('alt').hidden=R.client||again||nx===retry;$('alt').onclick=retry;
  $('rHome').textContent=R.client?'Leave crew':host?'Crew room':'Home';
  $('rHome').onclick=R.client?function(){uiLeaveCrew();goHome();}:goHome;
  uiShow('vRes');
  /* a thumb still tapping for the harpoon must not press anything */
  $('vRes').classList.add('fresh');uiWait(500,function(){$('vRes').classList.remove('fresh');});
  for(i=0;i<R.stars;i++)(function(k){uiWait(250+k*step,function(){$('rStars').children[k].className='in';if(!CALM)uiNoise('star'+(k+1),'attach');});})(i);
  uiWait(250+R.stars*step,function(){uiCount(SAVE.cr-P.total,SAVE.cr);});
}

/* ---- wiring ---- */
function uiInit(){
  SND.musicOff=!!(SAVE.set&&SAVE.set.musicOff);
  runInit();$('hPlay').onclick=function(){NET.role='solo';startRun();};
  $('hMap').onclick=uiMap;$('hShop').onclick=function(){uiShop();};$('hDay').onclick=uiDaily;$('hCrew').onclick=function(){uiShow('vCrew');};
  $('hSnd').onclick=$('pSnd').onclick=function(){$('snd').click();uiSound();};$('pMus').onclick=uiMusic;
  $('hShare').onclick=shareGame;
  $('mapGo').onclick=function(){if(isOpen(UIV.sel))playLevel(UIV.sel);};
  $('dayGo').onclick=function(){playDaily();};
  $('uiPause').onclick=function(){setPause(true);};
  $('pGo').onclick=function(){setPause(false);};
  $('pRetry').onclick=function(){setPause(false,true);retry();};
  $('pHome').onclick=goHome;
  $('rShop').onclick=function(){uiShop();};
  $('lobby').addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button');if(!b||b.disabled)return;
    if(b.hasAttribute('data-back'))uiGoBack();
    else if(b.dataset.lv!==undefined)uiPick(+b.dataset.lv);
    else if(b.dataset.buy){
      var id=b.dataset.buy;if(!uiBuy(id))return;
      if(UIV.cur==='vShop')uiShop(id);else{if(UIV.crT){cancelAnimationFrame(UIV.crT);UIV.crT=null;}uiStarsNow(lastR);uiStop();$('vRes').classList.remove('fresh');$('rCr').textContent=SAVE.cr;uiOffer(true);}
    }
  });
  window.addEventListener('resize',uiAim);
}
/* keys inside menus: handled before the game sees them, so that a press on a menu never fires a harpoon */
window.addEventListener('keydown',function(e){
  if(!UIV.cur)return;
  var c=e.code,v=$(UIV.cur),a=document.activeElement,go,own;
  if(c==='ArrowUp'||c==='ArrowDown'){v.scrollTop+=c==='ArrowUp'?-70:70;e.preventDefault();e.stopImmediatePropagation();return;}
  if(c==='Escape'&&!e.repeat){
    if(UIV.cur==='vMap'||UIV.cur==='vShop'||UIV.cur==='vDay'||UIV.cur==='vCrew'||UIV.cur==='vPause')uiGoBack();
    return;
  }
  if(c!=='Enter'&&c!=='NumpadEnter'&&c!=='Space')return;
  if(a&&a.tagName==='A'&&c!=='Space')return;
  e.preventDefault();e.stopImmediatePropagation();K[c]=true;
  if(e.repeat||performance.now()-UIV.at<600)return;
  try{sndInit();}catch(_){}
  own=a&&a.tagName==='BUTTON'&&v.contains(a);
  go=own?a:v.querySelector('[data-go]');
  if(go&&!go.disabled&&go.offsetWidth)go.click();
},true);

/* ---- once a frame: the readouts, and easing the picture across for docked menus ---- */
function uiSet(id,v){if(UIV.seen[id]!==v){UIV.seen[id]=v;$(id).textContent=v;}}
function uiFlag(el,key,cls,on){if(UIV.seen[key]!==on){UIV.seen[key]=on;el.classList.toggle(cls,on);}}
function uiTick(dt){
  uiFlag(document.body,'coop','coop',NET.role!=='solo');uiFlag(document.body,'mute','muted',!!(SND.muted||SND.cgMute));
  var k=CALM?1:Math.min(1,7*(dt||1/60));UIV.ox+=(UIV.tx-UIV.ox)*k;UIV.oy+=(UIV.ty-UIV.oy)*k;
  if(Math.abs(UIV.ox)+Math.abs(UIV.oy)>0.002){var w=window.innerWidth,h=window.innerHeight;cam.setViewOffset(w,h,UIV.ox*w,UIV.oy*h,w,h);UIV.vo=true;}
  else if(UIV.vo){UIV.vo=false;UIV.ox=UIV.oy=0;cam.clearViewOffset();}
  if(state!=='play')return;
  var left=LV.limit>0?Math.max(0,Math.ceil(LV.limit-t)):-1,i,st=$('hudStars').children,bar=$('hudBar'),n,crew=$('hudCrew').children,p,m=ME();
  uiSet('hudSec',left<0?'':''+left);uiSet('hudLv',left<0?(RUN.on?'Rock '+(RUN.n+1):DAILY.on?'Daily':'Level '+(playLv+1)):'s');
  uiFlag($('hudClock'),'urg','urgent',left>=0&&left<15);
  uiFlag(st[2],'s3','off',t>LV.par);uiFlag(st[1],'s2','off',t>Math.round(LV.par*1.8));
  uiFlag($('hudTask'),'haul','haul',!D.lock);
  n=D.lock?SEAM.length:1;
  if(UIV.seen.n!==n){UIV.seen.n=n;UIV.seen.b=[];var hh='';for(i=0;i<n;i++)hh+='<span><i></i></span>';bar.innerHTML=hh;}
  function fill(j,v){v=Math.round(v*100)/100;if(UIV.seen.b[j]!==v){UIV.seen.b[j]=v;bar.children[j].firstChild.style.transform='scaleX('+v+')';}}
  if(D.lock){
    UIV.haul0=0;uiSet('hudLabel','Drilled');uiSet('hudVal',Math.floor(drillPct()*100)+'%');
    for(i=0;i<n;i++)fill(i,SEAM[i].pr);
  }else{
    var d=Math.max(0,Math.hypot(D.pos.x-SH.x,D.pos.z-SH.z)-dockR());if(!UIV.haul0)UIV.haul0=Math.max(4,d);
    uiSet('hudLabel',D.cap?'Docking':'To ship');uiSet('hudVal',d.toFixed(0)+' m');fill(0,Math.max(0,Math.min(1,1-d/UIV.haul0)));
  }
  /* one light per miner: lit while they are drilling, or while they are on the rope */
  for(i=0;i<3;i++){p=players[i];uiFlag(crew[i],'co'+i,'gone',jobOff(p));
    if(!UIV.seen['cc'+i]){UIV.seen['cc'+i]=1;crew[i].style.setProperty('--c',CHEX[i]);}
    uiFlag(crew[i],'c'+i,'on',D.lock?p.drill>=0:!!(p.rope&&p.rope.type==='d'));}
}

