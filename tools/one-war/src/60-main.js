/* ---------- the loop ---------- */
var G=null,role='C',playing=false,over=false,bots={C:{},D:{}},plays=0,lastF=0,fN=0,fT=0,fps=0,fMin=999,lastW=0,slow=0;
var stopT=0,stopL=0;function freeze(s){var n=performance.now();if(CALM||n-stopL<300)return;stopL=n;stopT=s;}
var lastFx=[];
var joinCode=(Q.get('join')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
function enter(){playing=true;over=false;lastW=0;fMin=999;$('words').innerHTML='';held=false;$('pick').dataset.w='';show('');draw.c=null;}
function begin(){plays++;G=OW.make({seed:(Date.now()%1e9)|0,wave:OW.clamp(+Q.get('wave')||1,1,3),tut:!Q.get('wave')&&(!trained||(NET.peer&&NET.newbie&&plays===1))});bots={C:{},D:{}};clearView();if(NET.peer)nsend({t:'go',r:other(role),pl:plays});enter();kg('start',NET.peer?'two':'bot');}
function finish(){if(over)return;playing=false;over=true;setTimeout(function(){play(G.phase==='won'?'win':'lose',{v:1});duck(.6);},350);stickOff();var s=G.st;$('endH').textContent=G.phase==='won'?'You held it':'The wall is gone';endSeats();
  $('stats').innerHTML=[[s.kills,'raiders wrecked'],[s.scrap,'loads of scrap dragged home'],[s.planted,'guns planted'],[s.stolen,'crates stolen by flyers'],[s.blown,s.blown===1?'time the Driver got blown up by your own side':'times the Driver got blown up by your own side']].map(function(r){return '<b>'+(+r[0]||0)+'</b><span>'+r[1]+'</span>';}).join('');
  setTimeout(function(){if(over)show('sEnd');},1300);kg('end',G.phase+G.wave);kg('fps',fMin===999?fps:fMin);}
function frame(now){requestAnimationFrame(frame);var dt=lastF?Math.min(.1,(now-lastF)/1000):.016;lastF=now;
  fN++;if(now-fT>1000){fps=Math.round(fN*1000/(now-fT));if(fT&&playing&&G.T>3){fMin=Math.min(fMin,fps);slow=fps<26?slow+1:0;if(slow>2&&QL>0&&Q.get('q')===null){QL--;slow=0;size();}}fN=0;fT=now;$('fps').textContent=fps+' fps, sharpness '+(QL+1);}
  if(!G)return;tick(dt,now);
  /* a hit freezes the picture for a few hundredths of a second. The battle itself never stops, so both phones stay together */
  if(stopT>0){stopT-=dt;soundTick(now);return;}
  draw(dt,now);if(playing)hud();soundTick(now);}
function tick(dt,now){
  if(playing){keysIn();if(role==='D')sendInput(now);
    if(role==='C'&&steer){if(now-steerT>60){steerT=now;order({k:'steer',x:steer.x,z:steer.z});}if(!G.run&&(steer.n=(steer.n||0)+1)>40)steer=null;else if(G.run)steer.n=0;}}
  if(NET.on&&!NET.host){guestStep(dt,now);}
  else if(playing&&!held){for(var left=dt;left>1e-4;left-=1/30){var s=Math.min(left,1/30);
      if(!NET.peer)Bots.human(G,bots[other(role)],s,other(role),lastFx);lastFx=[];OW.step(G,s);}
    lastFx=G.fx.slice();G.fx.forEach(playFx);hostSend(now);G.fx=[];
    if(G.phase==='won'||G.phase==='lost'){if(NET.peer){snap();nsend(endMsg());}finish();}}
  if(playing&&G.phase==='wave'&&G.wave!==lastW){lastW=G.wave;kg('wave',G.wave);if(role==='C'&&NET.on&&NET.host===false)G.picked='';word('S','Wave '+G.wave);play('wave',{v:.95});duck(.5);}}
setRole('C');if(SOLO){$('sendE').hidden=true;$('homeP').textContent='Hold the wall for three waves. One of you sees everything but can\'t move anything, the other does all the lifting. A bot plays the seat you don\'t pick.';}if(trained)$('homeS').textContent='';try{sndMode=(+localStorage.getItem('ow_snd')||0)%3;$('snd').textContent=['Sound on','Music off','Sound off'][sndMode];}catch(e){}
if(joinCode.length>=4)show('sJoin');else show('sHome');
G=OW.make({});requestAnimationFrame(frame);
