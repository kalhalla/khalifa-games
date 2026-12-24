/* ---------- first-minute coach: three prompts on level 1, then out of the way ---------- */
var COACH={step:0,t:0,off:false,sx:null,sz:null,moved:0};
var coachLast='';
function coachReset(){COACH.step=0;COACH.t=0;COACH.moved=0;COACH.sx=null;}
function coachSay(txt){var c=$('coach');if(!txt){c.classList.remove('on');coachLast='';return;}if(txt!==coachLast){coachLast=txt;$('coachT').innerHTML=txt;}c.classList.add('on');}
function coachDone(){COACH.off=true;coachSay('');if(!SAVE.tut){SAVE.tut=1;persist();}}
$('coachX').onclick=coachDone;
function coachTick(dt){
  var m=ME();
  if(COACH.off||SAVE.tut||state!=='play'||playLv!==0||!m){coachSay('');return;}
  COACH.t+=dt;
  if(COACH.sx===null){COACH.sx=m.pos.x;COACH.sz=m.pos.z;}
  var hooked=m.rope&&m.rope.type==='d';
  if(COACH.step===0){
    coachSay('Drag anywhere to fly. You are in almost no gravity, so you keep drifting.');
    if(m.thrusting)COACH.moved+=dt;
    if(COACH.moved>0.9||m.drill>=0||!D.lock||Math.hypot(m.pos.x-COACH.sx,m.pos.z-COACH.sz)>3){COACH.step=1;COACH.t=0;}
  }else if(COACH.step===1){
    if(D.lock)coachSay(m.drill>=0?'Drilling! It bucks, so steer to stay on the seam.':'The diamond is stuck. Fly to a <b>glowing seam</b> and keep pushing into the rock to drill.');
    else coachSay('It\'s loose! Tap the <b>blue diamond</b> to harpoon it.');
    if(hooked){COACH.step=2;COACH.t=0;}
  }else if(COACH.step===2){
    coachSay('Now fly away from the diamond to haul it. Aim it at the ship\'s open port.');
    if(!hooked&&COACH.t>3)COACH.step=1;
    if(COACH.t>25){COACH.step=3;COACH.t=0;}
  }else if(COACH.step===3){
    coachSay('Watch for red rings: rocks cross there and cut ropes. Tap a rock or the ship to anchor yourself.');
    if(COACH.t>7)coachDone();
  }
}
