/* ---------- sound, words, buttons, screens ---------- */
function $(i){return document.getElementById(i);}
var NAME={C:'Commander',D:'Driver'},SCR=['sHome','sHost','sJoin','sEnd','sGuide'];
var alT=0;function alarm(){var n=performance.now();if(n-alT<4000)return;alT=n;word('S','They are hitting the wall!');play('warn',{v:.9});}
function kg(n,v){try{if(window.kgEvent)window.kgEvent(n,v);}catch(e){}}
function word(who,t){var b=document.createElement('b');b.className=who;b.textContent=t;var w=$('words'),d=document.createElement('div');d.appendChild(b);w.appendChild(d);while(w.children.length>2)w.removeChild(w.firstChild);setTimeout(function(){d.remove();},who==='S'?3200:2800);}
function pop(t,x,z){var p=toScr(x,2.5,z),e=document.createElement('div');e.textContent=t;e.style.cssText='position:fixed;z-index:4;transform:translate(-50%,-50%);font-weight:900;font-size:19px;color:#ffc83d;pointer-events:none;white-space:nowrap;text-shadow:0 1px 3px #000;left:'+OW.clamp(p.x,60,W-60)+'px;top:'+OW.clamp(p.y,110,H-130)+'px';$('game').appendChild(e);if(e.animate)e.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:'0 -50px'}],{duration:1100});setTimeout(function(){e.remove();},1050);}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.big')){audio();play('click',{v:.7});}},true);
function show(id){SCR.forEach(function(s){$(s).hidden=s!==id;});$('game').hidden=!!id;$('snd').hidden=$('help').hidden=!!id;}
function setRole(r){role=r;sel='';$('cui').hidden=$('dtag').hidden=r!=='C';$('dui').hidden=r!=='D';$('game').className=r==='D'?'d':'';$('cash').hidden=r!=='C';inp.x=inp.z=0;stickOff();draw.c=null;PTS={};pinch=tap=null;busy=false;ZS.C=ZS.D=0;CP.x=CP.z=0;ZD.C=9999;if(!ZD.D)ZD.D=zHome('D');}
/* ---- the Commander's fingers ---- */
var sel='',ptr=null,inp={x:0,z:0},keys={},steerT=0,steer=null;
function pickSel(s){play('click',{v:.7});if(s==='strike'?G.strikes<1||G.run:G.cash<OW.K.COST[s]){word('S',s==='strike'?'The airstrike is still charging.':'Not enough cash. The Driver has to drag scrap home.');return;}sel=sel===s?'':s;}
function tapC(px,py){var g=toGround(px,py);
  if(G.tut===1&&sel!=='g')return;
  if(sel==='g'||sel==='m'){if(g.z<12.9){word('S','Crates only land in your yard, behind the wall.');return;}order({k:'buy',ty:sel,x:g.x,z:g.z});sel='';return;}
  if(sel==='strike'){order({k:'strike',x:g.x,z:g.z});sel='';steer={x:g.x,z:g.z};return;}
  /* nearest thing under the finger, measured on screen: enemies first, then jobs for the Driver, else open ground */
  var b=null,bd=30,i,o,p,l;G.E.forEach(function(e){p=toScr(e.x,e.ty==='f'?3:.9,e.z);l=OW.hyp(p.x-px,p.y-py);if(l<bd){bd=l;b=e;}});
  if(b){fire(b.ty==='f'?b.x+b.vx*.8:g.x+b.vx*.6,b.ty==='f'?b.z+b.vz*.8:g.z+b.vz*.6);return;}
  bd=32;var c=null;for(i=0;i<G.O.length;i++){o=G.O[i];if(o.st!=='ground'&&o.st!=='set')continue;p=toScr(o.x,.5,o.z);l=OW.hyp(p.x-px,p.y-py);if(l<bd){bd=l;c={k:'mark',id:o.id};}}
  for(i=1;i<OW.PADS.length;i++)if(!OW.padUsed(G,i)){p=toScr(OW.PADS[i][0],0,OW.PADS[i][1]);l=OW.hyp(p.x-px,p.y-py);if(l<bd){bd=l;c={k:'mark',pad:i};}}
  if(c)order(c);else fire(g.x,g.z);}
function fire(x,z){if(G.gcd>.05){play('click',{v:.5});return;}order({k:'fire',x:x,z:z});if(!NET.host)G.gcd=OW.K.CD;barrel.rotation.y=0;}
/* ---- the Driver's thumb ---- */
function stickOff(){$('stick').style.display='none';ptr=null;inp.x=inp.z=0;}
var PTS={},pinch=null,tap=null,busy=false;
function pts(){return Object.keys(PTS).map(function(k){return PTS[k];});}
CV.addEventListener('pointerdown',function(e){audio();if(!playing||!G)return;try{CV.setPointerCapture(e.pointerId);}catch(_){}
  PTS[e.pointerId]={x:e.clientX,y:e.clientY};var L=pts();
  /* a second finger means zoom, whatever the first was doing */
  if(L.length===2&&!steer){pinch={l:OW.hyp(L[0].x-L[1].x,L[0].y-L[1].y),d:Math.min(ZD[role]||zHome(role),zMax(role)),x:(L[0].x+L[1].x)/2,y:(L[0].y+L[1].y)/2};tap=null;busy=true;if(role==='D')stickOff();return;}
  if(L.length>1||busy)return;
  if(role==='C'){ptr={id:e.pointerId};if(sel==='strike'){tapC(e.clientX,e.clientY);return;}tap={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,pan:false};return;}
  if(ptr)return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY};var s=$('stick').style;s.display='block';s.left=e.clientX+'px';s.top=e.clientY+'px';$('knob').style.transform='';});
function panBy(dx,dy){var m=2*Math.min(ZD.C,fitC.d)*Math.tan(cam.fov*Math.PI/360)/H/U3;CP.x-=dx*m;CP.z-=dy*m*1.15;clampCP();}
CV.addEventListener('pointermove',function(e){var P=PTS[e.pointerId];if(P){P.x=e.clientX;P.y=e.clientY;}
  if(pinch){var L=pts();if(L.length<2)return;var l=OW.hyp(L[0].x-L[1].x,L[0].y-L[1].y),mx=(L[0].x+L[1].x)/2,my=(L[0].y+L[1].y)/2;if(role==='C')panBy(mx-pinch.x,my-pinch.y);pinch.x=mx;pinch.y=my;setZoom(pinch.d*pinch.l/Math.max(20,l),mx,my);return;}
  if(!ptr||e.pointerId!==ptr.id)return;
  if(role==='C'){if(steer){var g=toGround(e.clientX,e.clientY);steer.x=g.x;steer.z=g.z;}else if(tap){if(!tap.pan&&OW.hyp(e.clientX-tap.x,e.clientY-tap.y)>(ZD.C>fitC.d?26:10))tap.pan=true;if(tap.pan)panBy(e.clientX-tap.lx,e.clientY-tap.ly);tap.lx=e.clientX;tap.ly=e.clientY;}return;}
  var dx=e.clientX-ptr.x,dy=e.clientY-ptr.y,l=OW.hyp(dx,dy),m=Math.min(l,46);if(l>1){dx=dx/l*m;dy=dy/l*m;}$('knob').style.transform='translate('+dx+'px,'+dy+'px)';inp.x=l<7?0:dx/46;inp.z=l<7?0:dy/46;});
function up(e){delete PTS[e.pointerId];var n=pts().length;if(pinch){if(n<2)pinch=null;}if(!n)busy=false;
  if(ptr&&e.pointerId===ptr.id){if(role==='D')stickOff();ptr=null;if(tap&&!tap.pan&&e.type==='pointerup'&&playing&&role==='C')tapC(tap.x,tap.y);}tap=null;}
CV.addEventListener('pointerup',up);CV.addEventListener('pointercancel',up);
CV.addEventListener('wheel',function(e){e.preventDefault();if(playing)zoomBy(Math.exp(OW.clamp(e.deltaY,-120,120)*.0022),e.clientX,e.clientY);},{passive:false});
$('zin').onclick=function(){zoomBy(.62);};$('zout').onclick=function(){zoomBy(1.6);};
document.addEventListener('contextmenu',function(e){if(e.target.id!=='lnk')e.preventDefault();});
$('skip').onclick=function(){order({k:'skip'});trainedNow();};$('goB').onclick=function(){order({k:'go'});};
/* the guide: from the menu, or in a battle from the ? button. A battle with a bot waits while it is read */
var guideBack='sHome',held=false;function guide(from){guideBack=from;held=from===''&&!NET.peer&&!(NET.on&&!NET.host);show('sGuide');$('gBack').textContent=from===''?'Back to the battle':'Got it';$('gTrain').hidden=from!=='sHome';$('sGuide').scrollTop=0;kg('guide');}
$('help').onclick=function(){guide('');};$('howto').onclick=function(){guide('sHome');};$('gBack').onclick=function(){held=false;show(guideBack);};$('gTrain').onclick=function(){trained=false;show('sHome');$('homeS').textContent='Training is on. Pick a seat to start.';};
function press(){if(!playing||role!=='D')return;order({k:'act'});$('act').style.scale='.9';setTimeout(function(){$('act').style.scale='';},90);}
$('act').addEventListener('pointerdown',function(e){e.preventDefault();audio();press();});
addEventListener('keydown',function(e){keys[e.code]=1;if(playing&&(e.key==='+'||e.key==='='))zoomBy(.75);if(playing&&e.key==='-')zoomBy(1.33);if(!playing||e.repeat)return;if(role==='D'&&(e.code==='Space'||e.code==='KeyE')){e.preventDefault();press();}if(role==='C'){if(e.code==='Digit1')pickSel('g');if(e.code==='Digit2')pickSel('m');if(e.code==='Digit3')pickSel('strike');}});
addEventListener('keyup',function(e){keys[e.code]=0;});
function keysIn(){var x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);if(x||z||keysIn.on){keysIn.on=x||z;if(!ptr){inp.x=x;inp.z=z;}}}
$('bG').onclick=function(){pickSel('g');};$('bM').onclick=function(){pickSel('m');};$('bStrike').onclick=function(){pickSel('strike');};
$('snd').onclick=function(){sndMode=(sndMode+1)%3;this.textContent=['Sound on','Music off','Sound off'][sndMode];setMode();try{localStorage.setItem('ow_snd',sndMode);}catch(e){}play('click');};
/* ---- the coach: one instruction at a time, and a finger pointing at the thing it means ---- */
var trained=false;try{trained=localStorage.getItem('ow_trained')==='1';}catch(e){}
function trainedNow(){trained=true;try{localStorage.setItem('ow_trained','1');}catch(e){}kg('trained');}
var TUT={C:[0,['Buy a gun','Tap the GUN button at the bottom.','bG'],['Tell your Driver where it goes','Tap pad 2, next to the road.'],['Now your Driver does the lifting','You see everything but can\'t move anything. They carry it to pad 2.'],['A raider! Fire the big gun','Tap the raider. The shell takes a second to land.'],['Wrecks are your money','Tap the wreck. Your Driver drags it home for £13.']],
  D:[0,['You drive the claw machine','Put your thumb on the left half and drag to walk. Your Commander is sending you a gun.'],['Fetch the crate','Walk up to it and press GRAB.'],['Fetch the crate','Walk up to it and press GRAB.'],['A raider! Knock it back','Walk up to it and press RAM. The gun shoots by itself.'],['Hook the wreck','Walk over it. It hooks on by itself.']]};
function first(L,f){for(var i=0;i<L.length;i++)if(f(L[i]))return L[i];return null;}
function coach(){var g=G,d=g.drv,n=g.tut,t,o,e,C=role==='C',r;
  if(n){t=TUT[role][n].slice();r={n:n,t:t[0],x:t[1],el:t[2]};
    var cr=first(g.O,function(q){return q.k==='c'&&q.st!=='set';}),wr=first(g.O,function(q){return q.k==='w';});e=g.E[0];
    if(C){if(n===1&&sel==='g'){r={n:1,t:'Drop it in your yard',x:'Tap the glowing ground behind the wall.',at:[-7,16]};}else if(n===2)r.at=OW.PADS[2];else if(n===3)r.at=[d.x,d.z];else if(n===4&&e)r.at=[e.x,e.z,1];else if(n===5&&wr){r.at=wr.st==='tow'?[d.x,d.z]:[wr.x,wr.z];if(g.mark||wr.st==='tow'){r.t='Your Driver is on it';r.x='Scrap buys more guns. No scrap, no guns.';}}}
    else{if((n===2||n===3)&&d.car){if(g.pad){r.t='Carry it to pad '+g.pad;r.x='Stand on the pad and press PLANT.';r.at=OW.PADS[g.pad];if(OW.ctx(g).a==='PLANT')r.el='act';}else{r.t='Which pad?';r.x='Your Commander is choosing. Ask them.';}}
      else if((n===2||n===3)&&cr){r.at=[cr.x,cr.z];if(cr.st==='air'){r.t='Here comes your gun';r.x='Walk to where it lands. Don\'t stand under it.';}else if(OW.ctx(g).a==='GRAB')r.el='act';}
      else if(n===4&&e){r.at=[e.x,e.z];if(OW.hyp(e.x-d.x,e.z-d.z)<3.2)r.el='act';}
      else if(n===5&&d.tow.length){r.t='Drag it to SCRAP';r.x='The gold circle in your yard. That pays for the next gun.';r.at=[OW.K.SX,OW.K.SZ];}else if(n===5&&wr)r.at=[wr.x,wr.z];}
    return r;}
  /* after training: short reminders, only when there is something to say */
  if(C){var loose=first(g.O,function(q){return q.k==='c'&&(q.st==='ground'||q.st==='drv');}),fl=first(g.E,function(q){return q.ty==='f'&&q.m!=='go';});
    if(sel==='g'||sel==='m')return {t:'Tap your yard to drop the crate'};if(sel==='strike')return {t:'Press the field and drag to steer the bombs'};if(g.run)return {t:'Drag to steer!'};
    if(fl)return {t:'Shoot that thief! Tap it',at:[fl.x,fl.z,3]};if(loose&&!g.pad)return {t:'Tap a pad number: where does it go?'};
    if(g.cash>=60&&g.phase!=='won'&&!g.O.some(function(q){return q.k==='c'&&q.st!=='set';}))return {t:'You can afford a gun'};
    if(g.cash<60&&!g.mark&&!d.tow.length&&first(g.O,function(q){return q.k==='w'&&q.st==='ground';}))return {t:'Out of cash? Tap a wreck to send your Driver'};return null;}
  if(d.st==='hang')return {t:'Let go before it carries you off!',el:'act'};if(d.st==='down')return {t:'Rebooting. Back in a moment'};if(d.st==='air')return null;
  var th=first(g.E,function(q){return q.ty==='f'&&q.m!=='go';});if(th&&!d.car)return {t:'A flyer is stealing a gun! RAM it'};var gl=goal();return gl?{t:gl.t}:null;}
var OFT={cash:'£50 now',strike:'A second airstrike',repair:'Mend the wall'};
var NEXT={C:{1:['Raiders on the left road','Your Driver can\'t see them coming. Tell them.'],2:['Raiders on BOTH roads, right side first','New: Airstrike. Press it, then drag along a road. It hits your Driver too.'],3:['Flyers that steal guns, and raiders','New: Rockets. Big blast, but they can\'t hit flyers. Tap flyers to shoot them.']},
  D:{1:['Raiders are coming','Only your Commander can see where. Ask.'],2:['More raiders are coming','New: your Commander has airstrikes. Red circles on the ground mean run.'],3:['Something is coming to steal your guns','RAM a flyer while it hovers over a gun.']}};
function txt(id,t){var e=$(id);if(e.textContent!==t)e.textContent=t;}
function hud(){var g=G,C=role==='C',lv=OW.level(g),w=Math.min(3,lv),brk=!g.tut&&(g.phase==='pick'||g.phase==='ready'),d=g.drv;
  txt('wv',g.tut?'Training':'Wave '+g.wave+' of '+OW.K.WAVES);$('wallfill').style.width=g.wall+'%';$('wallfill').style.background=g.wall>50?'#2fd6bd':g.wall>25?'#ffc83d':'#ff5a3a';txt('cash','£'+g.cash);
  $('brk').hidden=!brk;
  if(brk){var N=NEXT[role][w];txt('brkn','Wave '+w+' in '+Math.ceil(g.pt)+'s');txt('brkh',N[0]);txt('brkp',N[1]);$('goB').hidden=!C;
    var of=OW.OFFER[g.wave],sh=C&&g.phase==='pick'&&!g.picked&&of;$('pick').hidden=!sh;if(sh&&$('pick').dataset.w!=g.wave){$('pick').dataset.w=g.wave;$('pick').innerHTML='';of.forEach(function(v){var b=document.createElement('button');b.textContent=OFT[v];b.onclick=function(){order({k:'pick',v:v});};$('pick').appendChild(b);});}}
  if(C){$('bG').className=(g.cash<60?'no ':'')+(sel==='g'?'on':'');$('bM').hidden=lv<3;$('bM').className=(g.cash<90?'no ':'')+(sel==='m'?'on':'');$('bStrike').hidden=lv<2;$('bStrike').className=(g.strikes<1?'no ':'')+(sel==='strike'?'on':'');
    txt('strt',g.run?'steer it!':g.strikes>1?g.strikes+' ready':g.strikes?'ready':Math.ceil(g.scd)+'s');$('strf').style.width=(g.strikes?100:100*(1-g.scd/OW.K.STRIKE))+'%';$('gunfill').style.width=100*(1-g.gcd/OW.K.CD)+'%';}
  else{var c=OW.ctx(g);txt('act',c.a||'…');$('act').className=(!c.a||(c.a==='RAM'&&d.rcd>0)?'dim ':'')+(c.a&&c.a!=='RAM'&&c.a!=='DROP'?'go':'');$('dhpf').style.width=d.hp+'%';}
  var k=coach(),full=!!(k&&k.n);$('skip').hidden=!full;$('coach').hidden=!k||(brk&&!full);
  if(k){$('coach').className=full?'full':'';$('cstep').hidden=!full;if(full)txt('cstep','Training: step '+k.n+' of 5');txt('ct',k.t);$('cx').hidden=!k.x;txt('cx',k.x||'');}
  /* the pointing finger */
  var pt=$('point'),x,y,q;if(k&&(k.el||(C&&k.at))&&!(brk&&!full)){if(k.el){q=$(k.el).getBoundingClientRect();x=q.left+q.width/2;y=q.top+4;}else{q=toScr(k.at[0],k.at[2]||.6,k.at[1]);x=q.x;y=q.y-14;}if(!k.el){x=OW.clamp(x,26,W-26);y=OW.clamp(y,250,H-130);}pt.hidden=false;pt.style.left=x+'px';pt.style.top=y+'px';}else pt.hidden=true;
  var dt=$('dtag');if(C){q=toScr(d.x,d.y+2.6,d.z);dt.style.left=q.x+'px';dt.style.top=q.y+'px';}
  var gone=NET.on&&!NET.host&&performance.now()-NET.last>2500;$('wait').hidden=!gone;if(gone)txt('waitt','Waiting for your friend\'s phone. The battle is paused until they are back on this page.');}
/* ---- screens ---- */
function link(){return (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?location.origin+location.pathname:'https://khalifa.games/one-war/')+'?join='+NET.code+(Q.get('relay')?'&relay='+encodeURIComponent(Q.get('relay')):'');}
function netState(ok){txt('hostS',ok?'The link works for as long as you keep this page open.':'No connection. Trying again. You can still start with a bot.');if(!NET.host&&!playing&&!over&&!ok)$('joinP').textContent='No connection. Trying again…';}
function seats(){var o=NET.peer?'Your friend':'Bot';txt('seatC',role==='C'?'You':o);txt('seatD',role==='D'?'You':o);txt('hostH',NET.peer?'Your friend is here':'Send the other seat');$('start').firstChild.nodeValue=NET.peer?'Start the battle':'Start with a bot';$('startS').hidden=!!NET.peer;$('start').classList.toggle('p',!!NET.peer);$('send').classList.toggle('p',!NET.peer);}
function host(r){audio();if(SOLO){setRole(r);begin();return;}NET.on=true;NET.host=true;NET.code='OW'+rid(5);setRole(r);$('lnk').value=link();seats();show('sHost');connect();kg('role',r);}
function guestWait(){show('sJoin');$('join').hidden=$('alone').hidden=true;$('joinP').textContent='You are the '+NAME[role]+'. '+(role==='C'?'You see everything but can\'t move anything. Buy guns, and tell your Driver where to put them.':'You drive the claw machine. Carry guns to their pads, ram raiders, and drag wrecks home for cash.')+' Waiting for your friend to start.';}
function swap(){setRole(other(role));bots={C:{},D:{}};seats();if(NET.peer)nsend({t:'role',r:other(role)});if(over)endSeats();kg('swap');}
function share(){kg('sent');var u=link(),t='Hold the base with me. I\'m the '+NAME[role]+', you\'re the '+NAME[other(role)]+'.';if(navigator.share&&matchMedia('(pointer:coarse)').matches){navigator.share({text:t,url:u}).catch(function(){});return;}
  function done(ok){var b=over?$('sendE'):$('send'),o=over?'Send the link':'Send the link';b.textContent=ok?'Link copied':'Copy the link above';setTimeout(function(){b.textContent=o;},1800);}
  if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){done(1);},function(){$('lnk').select();done(0);});else{$('lnk').select();done(0);}}
function endSeats(){txt('endP',(G.phase==='won'?'Three waves held, with '+Math.round(G.wall)+'% of the wall still standing.':'You reached wave '+G.wave+' of '+OW.K.WAVES+'.')+' Next battle, you are the '+NAME[role]+'.');}
$('pickC').onclick=function(){host('C');};$('pickD').onclick=function(){host('D');};$('send').onclick=$('sendE').onclick=share;$('lnk').onclick=function(){this.select();};
$('start').onclick=function(){audio();begin();};$('swapH').onclick=swap;
$('swapE').onclick=function(){if(NET.host)swap();else nsend({t:'swap'});};
$('again').onclick=function(){audio();kg('again');if(NET.host)begin();else nsend({t:'again'});};
$('join').onclick=function(){audio();NET.on=true;NET.host=false;NET.code=joinCode;$('join').hidden=true;$('joinP').textContent='Looking for your friend. They need to have the game open on their phone.';connect();kg('opened');};
$('alone').onclick=function(){NET.on=false;NET.joined=false;clearTimeout(NET.to);if(NET.ws){NET.ws.onclose=null;NET.ws.close();NET.ws=null;}history.replaceState(null,'',location.pathname);show('sHome');};
