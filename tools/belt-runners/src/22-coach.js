/* ---------- coach: one short line at a time ----------
   On level 1 it is the whole tutorial. On any other level you have not finished yet, it shows the level's hint for a few seconds.
   coachTick runs once a frame for everyone, so it also drives the menus' own per-frame work (uiTick). */
var COACH={off:false,t:0,moved:0,sx:null,sz:null,cut:false,hooked:0,chk:0,hi:false};
var coachLast='',coachTouch=false,coachV=null;
try{coachTouch=window.matchMedia('(pointer:coarse)').matches;}catch(_){}
/* trust what the player actually uses, not what the device claims */
window.addEventListener('pointerdown',function(e){coachTouch=e.pointerType!=='mouse';},true);
window.addEventListener('keydown',function(e){if(/^(Key[WASD]|Arrow|Space)/.test(e.code))coachTouch=false;},true);
function coachReset(){COACH.t=0;COACH.moved=0;COACH.sx=null;COACH.cut=false;COACH.hooked=0;COACH.chk=0.5;coachHigh(window.innerHeight>window.innerWidth);}
function coachSay(txt){
  var c=$('coach');
  if(txt!==coachLast){coachLast=txt;if(txt)$('coachT').textContent=txt;c.classList.toggle('on',!!txt);}
}
function coachLesson(){return !COACH.off&&!SAVE.tut&&state==='play'&&playLv===0&&!DAILY.on;}
function coachDone(){if(coachLesson()){COACH.off=true;SAVE.tut=1;persist();}COACH.cut=true;document.body.classList.remove('coaching');coachSay('');}
$('coachX').onclick=coachDone;
/* the level's own hint, cut at a full stop so that it stays short */
function coachHint(){
  var a=String(LV.hint||'').match(/[^.!?]+[.!?]+/g)||[],o='',i;
  for(i=0;i<a.length;i++){if(o&&(o+a[i]).length>105)break;o+=a[i];}
  return o.trim();
}
function coachLine(m,dt){
  var q=coachTouch,left=0,i,hk=m.rope&&m.rope.type==='d';
  if(COACH.sx===null){COACH.sx=m.pos.x;COACH.sz=m.pos.z;}
  if(m.thrusting)COACH.moved+=dt;
  if(m.respawn>0)return 'You drifted off into space. Back in a moment';
  if(!m.rope&&Math.hypot(m.pos.x,m.pos.z)>24)return (q?'Drifting away! Tap':'Drifting away! Click')+' the asteroid to reel yourself in';
  if(D.lock){
    for(i=0;i<SEAM.length;i++)if(SEAM[i].pr<1)left++;
    if(m.drill>=0)return 'Keep pushing. Steer against the bucking';
    if(COACH.moved<0.5&&Math.hypot(m.pos.x-COACH.sx,m.pos.z-COACH.sz)<2.5)return q?'Drag anywhere to fly':'Fly with WASD or the arrow keys';
    if(left<SEAM.length)return left>1?'One down. On to the next glowing seam':'One seam left. Fly round and drill it';
    return 'Push into a glowing seam to drill it';
  }
  if(D.cap||D.falling)return '';
  if(hk){
    COACH.hooked+=dt;
    if(Math.hypot(D.pos.x-SH.x,D.pos.z-SH.z)<dockR()+1.5)return 'Nearly there. Into the open port!';
    return 'Hooked! Fly to the ship and drag it home';
  }
  if(m.rope)return q?'Tap the blue diamond to harpoon that instead':'Click the blue diamond to harpoon that instead';
  if(COACH.hooked>0)return q?'You let go. Tap the diamond to hook it again':'You let go. Press Space to hook it again';
  return q?'It\'s loose! Tap the diamond to harpoon it':'It\'s loose! Click it or press Space to harpoon it';
}
/* keep the plate off you, the diamond and the seams. Upright it lives at the top, clear of your thumb; on a wide screen at the
   bottom, clear of the ship. If something important is there and the other end is free, it moves. */
function coachPlace(m){
  var c=$('coach'),r=c.getBoundingClientRect(),W0=window.innerWidth,H0=window.innerHeight,i,pts=[[m.pos.x,m.pos.z]],low=false,hi=false,tall=H0>W0,g=COACH.hi!==tall?60:20;
  if(!r.width)return;
  if(D.lock)for(i=0;i<SEAM.length;i++){if(SEAM[i].pr<1)pts.push([SEAM[i].x,SEAM[i].z]);}else pts.push([D.pos.x,D.pos.z]);
  if(!coachV)coachV=new THREE.Vector3();
  for(i=0;i<pts.length;i++){
    coachV.set(pts[i][0],1,pts[i][1]);W.localToWorld(coachV);coachV.project(cam);
    var x=(coachV.x+1)/2*W0,y=(1-coachV.y)/2*H0;
    if(x<r.left-30||x>r.right+30)continue;
    if(y>H0-r.height-30-g)low=true;if(y<90+r.height+g)hi=true;
  }
  coachHigh(tall?!(hi&&!low):low&&!hi);
}
function coachHigh(v){if(v!==COACH.hi){COACH.hi=v;$('coach').classList.toggle('high',v);}}
function coachTick(dt){
  uiTick(dt);
  var m=ME(),on=coachLesson()&&!!m&&!PAUSED,txt='';
  document.body.classList.toggle('coaching',on);
  if(state==='play'&&!PAUSED&&m&&!COACH.cut){
    COACH.t+=dt;
    if(on)txt=LV.jobs?jobLine(m):coachLine(m,dt);
    else if(RUN.on){if(COACH.t<5.5&&RUN.n>0)txt=coachHint();}
    else if(playLv>0||DAILY.on){
      if(COACH.t<6.5&&(DAILY.on?!dailyBest():!SAVE.best[playLv]))txt=coachHint();
    }
  }
  if(state!=='play'||!PAUSED)coachSay(txt);
  if(txt&&(COACH.chk-=dt)<=0){COACH.chk=0.4;coachPlace(m);}
}
