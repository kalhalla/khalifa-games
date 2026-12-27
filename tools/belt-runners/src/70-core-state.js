/* ---------- game state ---------- */
var state='menu',t=0,TIER=0,PAUSED=false,lastR=null;
/* every extra person adds a fixed weight to the diamond, because a person pulls far harder than the bot they replace. A fixed
   amount, not a multiple: multiplying makes the big stones impossible before it makes the small ones interesting.
   Set again whenever someone joins or leaves. */
var CREWT=[0,0,3,6];
function people(){var n=1;for(var i=1;i<players.length;i++)if(players[i].remote)n++;return n;}
function weigh(){D.m=LV.m+(LV.jobs?(people()>2?7:0):CREWT[people()]);}
function setupLevel(){
  LV=Object.assign({},RUN.on?runRock(RUN.seed,RUN.n):DAILY.on?DAILY.lv:LEVELS[lv]);if(LV.limit>0&&!LV.jobs)LV.limit+=12*(people()-1); /* heavier stones, so more time per extra person */playLv=lv;TIER=LV.tier||0;applySector(LV.sec||0);
  D.r=LV.r;weigh();D.pos=V(0,-(RR+D.r*0.3));D.vel=V(0,0);D.ang=0.4;D.av=0;D.lock=true;D.pop=false;setSeams();buildCrust();rock.rotation.set(0,rock.rotation.y%6.2832,0);D.fall=0;D.falling=false;D.cap=false;D.winch=false;D.freeT=0;
  var s=D.r/1.7;D.mesh.scale.set(s,s*1.25,s);
  SH.hx=0;SH.hz=-LV.sd;SH.x=0;SH.z=-LV.sd;SH.vx=SH.vz=SH.ang=SH.av=0;SH.nat=0;buildShip();shipG.position.set(0,0,SH.z);
  scatterDebris();hazSetup();
  for(var q=0;q<inc.length;q++){inc[q].on=false;inc[q].m.visible=false;inc[q].ring.visible=false;inc[q].ln.visible=false;}
  incT=LV.inc>0?LV.inc*0.9:1e9;
}
/* what the menus may call */
function playLevel(i){DAILY.on=RUN.on=false;lv=int(i,0,LEVELS.length-1);reset();}
function playDaily(){RUN.on=false;DAILY.on=true;DAILY.lv=genDaily(dayKey(0));reset();}
function retry(){if(NET.role==='client')return;if(RUN.on)startRun();else reset();}
function nextLevel(){if(NET.role==='client')return;playLevel(Math.min(lv+1,LEVELS.length-1));}
function isOpen(i){return JOBTEST?i<JOBTEST:i<=SAVE.unlocked;}
function goHome(){if(NET.role==='host'&&state==='play')send({t:'end',w:0,tm:r2(t),m:'The host went back to the menu.'});if(NET.role==='client')uiLeaveCrew();hush();if(state==='play')cgPlay(false);setPause(false,true);state='menu';clearTimeout(RUN.timer);RUN.on=false;RUN.view='';document.body.classList.remove('run');sndScene('menu',LV.sec||0);uiHome();menuPose();}
/* the picture behind the menu: the job half done, three on the ropes. Looks only; starting a level sets everything afresh */
function menuPose(){
  if(NET.role!=='solo')return;D.lock=D.pop=D.cap=D.falling=false;D.pos=V(0.6,-(RR+D.r+3.4));D.vel=V(0,0);D.ang=0.75;hazClear();
  SH.x=2.2;SH.z=D.pos.z-9.5-D.r;SH.ang=-0.12;
  var q=[[-3.6,-4.6,-3.5,-5],[4.9,-3.4,5,-4],[-4.6,2.4,-5,1]],i;
  for(i=0;i<3;i++){var p=players[i],dx=q[i][0],dz=q[i][1],l=Math.hypot(dx,dz),c=Math.cos(-D.ang),s=Math.sin(-D.ang),rx=dx/l*D.r,rz=dz/l*D.r;p.pos=V(D.pos.x+dx,D.pos.z+dz);p.vel=V(0,0);p.input=V(q[i][2]/7,q[i][3]/7);p.thrusting=true;p.respawn=0;p.g.visible=true;p.drill=-1;
    p.rope={type:'d',ox:rx*c-rz*s,oz:rx*s+rz*c,rest:l-D.r,t0:-9,dur:0.1,puffed:true};}
  camYawA=0.55;camYawM=0;
}
/* only a solo game can stop the clock */
function setPause(on,quiet){
  on=!!on&&state==='play'&&NET.role==='solo';if(on===PAUSED)return;PAUSED=on;K={};stickV.x=stickV.z=0;
  if(!quiet){if(on)hush();cgPlay(!on);uiPause(on);}
}
document.addEventListener('visibilitychange',function(){if(document.hidden){K={};stickV.x=stickV.z=0;setPause(true);}});
window.addEventListener('blur',function(){K={};stickV.x=stickV.z=0;setPause(true);});
window.addEventListener('keydown',function(e){if(e.code==='KeyP')setPause(!PAUSED);});
function reset(){
  PAUSED=false;setupLevel();
  t=0;state='play';hinted=false;swoopT=0;shake=0;slowT=0;
  for(var i=0;i<players.length;i++){
    var p=players[i];release(p);
    p.pos=V(p.sp.x,p.sp.z);p.vel=V(0,0);p.respawn=0;p.g.visible=true;p.distract=0;p.fireCd=0;p.nag=0;p.drill=-1;p.sk=-1;
  }
  uiHide();runBegin();if(RUN.on&&RUN.n===0)clipForget();jobReset();
  cgPlay(true);sfx('start');sndScene('play',LV.sec||0);
  try{if(window.kgEvent)window.kgEvent('start',(RUN.on?'R'+(RUN.n+1):DAILY.on?'D':'L'+(lv+1))+'-'+NET.role);}catch(_){}
  coachReset();
  camYawA=0;camYawM=0;camPitchM=0;
  if(NET.role==='host')send(goMsg());
}
function celebrate(){
  swoopT=2.8;
  for(var cf=0;cf<70;cf++){var ca=rnd()*Math.PI*2,cs=3+rnd()*7,cc=[[1,0.84,0.29],[0.43,0.9,1],[1,0.48,0.24]][cf%3];emit(SH.x,2.5,SH.z,Math.cos(ca)*cs,2+rnd()*8,Math.sin(ca)*cs,1.6,cc[0],cc[1],cc[2]);}
}
/* the run is over, on the device that runs the physics: tell friends, then settle up */
function finish(win,msg){
  if(NET.role==='host')send(win?{t:'end',w:1,tm:Math.round(t*10)/10,v:RUN.val}:{t:'end',w:0,tm:Math.round(t*10)/10,m:msg});
  settle(win,msg);
}
/* everyone settles their own stars, credits and records, then the menus show the result */
function settle(win,msg){
  if(state!=='play')return;
  if(RUN.on){runSettle(win,msg||'');return;}
  hush();cgPlay(false);PAUSED=false;
  try{if(window.kgEvent)window.kgEvent(win?'win':'lose',(DAILY.on?'D':'L'+(playLv+1))+'-'+NET.role+'-'+Math.round(t));}catch(_){}
  var tm=Math.round(t*10)/10,n=win?(t<=LV.par?3:(t<=LV.par*1.8?2:1)):0,i=playLv,dy=DAILY.on,
      old=dy?3:(SAVE.stars[i]|0),first=win&&(dy?!dailyBest():SAVE.unlocked<=i),R;
  var pay=payFor(win,dy?8:i,n,old,first,!D.lock);
  if(win&&LV.jobs){pay.bonus=jobBonus();pay.total+=pay.bonus;}
  R={win:win,msg:msg||'',daily:dy,lv:i,name:LV.n,t:tm,par:LV.par,par2:Math.round(LV.par*1.8),stars:n,oldStars:dy?0:old,best:0,record:false,pay:pay,first:first,last:!dy&&i>=(JOBTEST||LEVELS.length)-1,streak:0,client:NET.role==='client'};
  SAVE.cr+=pay.total;
  if(win&&dy){R.record=dailyRecord(LV.seed,tm);R.best=dailyBest();R.streak=dailyStreak();}
  else if(win){
    if(n>old)SAVE.stars[i]=n;
    if(!SAVE.best[i]||tm<SAVE.best[i]){R.record=!!SAVE.best[i];SAVE.best[i]=tm;}
    R.best=SAVE.best[i];if(SAVE.unlocked<i+1)SAVE.unlocked=i+1;SAVE.tut=1;
  }
  persist();R.credits=SAVE.cr;lastR=R;
  state=win?'won':'lost';
  if(win){celebrate();sfx('win');try{var S=cgS();if(S&&(n===3||first))S.game.happytime();}catch(_){}}else sfx('lose');
  sndScene(win?'won':'lost',LV.sec||0);
  uiResult(R);
}
