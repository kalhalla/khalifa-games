/* ---------- sound: everything is synthesised, nothing to download ---------- */
var SND={ctx:null,master:null,nb:null,thr:null,thrG:null,del:null,muted:false,cgMute:false,nextBell:0,tick:null};
try{SND.muted=localStorage.getItem('br3m')==='1';}catch(_){}
function sndVol(){return(SND.muted||SND.cgMute)?0:0.7;}
function sndApply(){
  if(SND.master&&SND.ctx)SND.master.gain.setTargetAtTime(sndVol(),SND.ctx.currentTime,0.05);
  var b=document.getElementById('snd');if(b)b.innerHTML=(SND.muted||SND.cgMute)?'&#128263;':'&#128266;';
}
function sndInit(){
  try{
    if(SND.ctx){if(SND.ctx.state!=='running')SND.ctx.resume();return;}
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var c=new AC();SND.ctx=c;
    SND.master=c.createGain();SND.master.gain.value=sndVol();SND.master.connect(c.destination);
    var nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=nb.getChannelData(0);
    for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    SND.nb=nb;
    /* thruster: looping noise through a band-pass, level follows how hard anyone is thrusting */
    var ns=c.createBufferSource();ns.buffer=nb;ns.loop=true;
    var bp=c.createBiquadFilter();bp.type='bandpass';bp.frequency.value=520;bp.Q.value=0.7;
    var tg=c.createGain();tg.gain.value=0;
    ns.connect(bp);bp.connect(tg);tg.connect(SND.master);ns.start();SND.thr=bp;SND.thrG=tg;
    /* drill: a rough buzz that climbs in pitch as the seam gives way */
    var dro=c.createOscillator();dro.type='sawtooth';dro.frequency.value=70;var drf=c.createBiquadFilter();drf.type='bandpass';drf.frequency.value=700;drf.Q.value=1.2;var drg=c.createGain();drg.gain.value=0;
    dro.connect(drf);drf.connect(drg);drg.connect(SND.master);dro.start();SND.dro=dro;SND.drg=drg;
    /* a soft echo for the bells */
    var dl=c.createDelay(1);dl.delayTime.value=0.42;var fb=c.createGain();fb.gain.value=0.38;var wet=c.createGain();wet.gain.value=0.5;
    dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(SND.master);SND.del=dl;
    /* drone: two detuned low sines and a very quiet breath of filtered noise */
    var dg=c.createGain();dg.gain.value=0.05;dg.connect(SND.master);
    [55,82.6,110.4].forEach(function(f,k){var o=c.createOscillator();o.type='sine';o.frequency.value=f;var g=c.createGain();g.gain.value=k===2?0.3:1;o.connect(g);g.connect(dg);o.start();
      var l=c.createOscillator();l.frequency.value=0.05+k*0.03;var lg=c.createGain();lg.gain.value=0.4;l.connect(lg);lg.connect(g.gain);l.start();});
    var ns2=c.createBufferSource();ns2.buffer=nb;ns2.loop=true;var lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=180;var g2=c.createGain();g2.gain.value=0.05;ns2.connect(lp);lp.connect(g2);g2.connect(SND.master);ns2.start();
    SND.tick=setInterval(sndMusic,300);
    sndApply();
  }catch(_){}
}
var PENT=[220,261.6,293.7,329.6,392,440,523.3,587.3,659.3];
function sndMusic(){
  var c=SND.ctx;if(!c||c.state!=='running'||SND.muted||SND.cgMute)return;
  if(c.currentTime<SND.nextBell)return;
  SND.nextBell=c.currentTime+2.2+Math.random()*4;
  var f=PENT[Math.floor(Math.random()*PENT.length)];
  tone(f,2.6,'sine',state==='play'?0.05:0.035,0,SND.del);
  if(Math.random()<0.35)tone(f*1.5,2.2,'sine',0.025,0,SND.del);
}
function tone(f,dur,type,vol,slide,extra,delay){
  var c=SND.ctx;if(!c||c.state!=='running')return;
  var t0=c.currentTime+(delay||0),o=c.createOscillator(),g=c.createGain();
  o.type=type||'sine';o.frequency.setValueAtTime(f,t0);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,slide),t0+dur);
  g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(0.0002,vol),t0+0.015);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  o.connect(g);g.connect(SND.master);if(extra)g.connect(extra);
  o.start(t0);o.stop(t0+dur+0.05);
}
function burstN(dur,vol,f0,f1,q,type){
  var c=SND.ctx;if(!c||c.state!=='running'||!SND.nb)return;
  var t0=c.currentTime,s=c.createBufferSource();s.buffer=SND.nb;s.loop=true;
  var fl=c.createBiquadFilter();fl.type=type||'bandpass';fl.Q.value=q||1;fl.frequency.setValueAtTime(f0,t0);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t0+dur);
  var g=c.createGain();g.gain.setValueAtTime(Math.max(0.0002,vol),t0);g.gain.exponentialRampToValueAtTime(0.0001,t0+dur);
  s.connect(fl);fl.connect(g);g.connect(SND.master);s.start(t0,Math.random());s.stop(t0+dur+0.05);
}
/* louder when it happens near you */
function nearV(x,z){var m=ME();if(!m||x===undefined)return 1;return Math.max(0.18,1-Math.hypot(x-m.pos.x,z-m.pos.z)/42);}
/* the game says what is going on: 'menu', 'play', 'won' or 'lost', and which sector */
function sndScene(name,sec){}
var SFX={
  click:function(){tone(660,0.08,'triangle',0.12,440);},
  start:function(){tone(220,0.5,'sawtooth',0.07,660);burstN(0.5,0.12,300,2200,0.8);},
  fire:function(x,z){var v=nearV(x,z);burstN(0.16,0.2*v,3200,600,2);tone(900,0.14,'square',0.06*v,180);},
  attach:function(x,z){var v=nearV(x,z);tone(110,0.22,'sine',0.35*v,48);burstN(0.07,0.2*v,1800,900,3);},
  crunch:function(x,z){var v=nearV(x,z);burstN(0.45,0.5*v,900,120,0.9,'lowpass');tone(70,0.3,'sine',0.3*v,35);},
  thump:function(x,z){var v=nearV(x,z);tone(95,0.28,'sine',0.5*v,40);burstN(0.14,0.25*v,500,150,1,'lowpass');},
  ping:function(x,z){var v=nearV(x,z);tone(880,0.5,'sine',0.14*v,0,SND.del);tone(1320,0.4,'sine',0.07*v);},
  snap:function(x,z){var v=nearV(x,z);burstN(0.09,0.35*v,5000,1200,2);tone(1400,0.12,'square',0.08*v,300);},
  clang:function(x,z){var v=nearV(x,z);tone(180,0.9,'square',0.12*v,170,SND.del);tone(271,0.8,'triangle',0.1*v,262);tone(412,0.5,'sine',0.08*v);burstN(0.2,0.3*v,2500,500,1.5);},
  warn:function(){tone(520,0.12,'square',0.04,0);tone(390,0.14,'square',0.04,0,0,0.14);},
  free:function(x,z){var v=nearV(x,z);tone(60,0.9,'sine',0.5*v,28);[660,990,1320].forEach(function(f,k){tone(f,0.8,'triangle',0.1*v,0,SND.del,0.08+k*0.07);});},
  win:function(){[523.3,659.3,784,1046.5,1318.5].forEach(function(f,k){tone(f,0.7,'triangle',0.16,0,SND.del,k*0.11);});},
  lose:function(){[392,311,261.6,196].forEach(function(f,k){tone(f,0.8,'sawtooth',0.07,f*0.97,SND.del,k*0.2);});}
};
function sfx(n,x,z){try{if(SND.ctx&&!SND.muted&&!SND.cgMute)SFX[n](x,z);}catch(_){}}
function sndFrame(dt){
  try{
    if(!SND.ctx||!SND.thrG)return;
    var lvl=0,i,p,m=ME();
    if(state==='play')for(i=0;i<players.length;i++){p=players[i];if(p.thrusting&&p.respawn<=0)lvl+=(p===m?1:0.3);}
    lvl=Math.min(1,lvl);
    if(SND.drg){var dl0=0,dp=0;if(state==='play'&&D.lock)for(i=0;i<players.length;i++){p=players[i];if(p.drill>=0&&SEAM[p.drill]){var dv=p===m?1:0.3;if(dv>dl0){dl0=dv;dp=SEAM[p.drill].pr;}}}
      SND.drg.gain.setTargetAtTime(dl0*0.16,SND.ctx.currentTime,0.04);SND.dro.frequency.setTargetAtTime(62+dp*70+Math.sin(camClock*37)*7,SND.ctx.currentTime,0.03);}
    SND.thrG.gain.setTargetAtTime(lvl*0.1,SND.ctx.currentTime,0.06);
    SND.thr.frequency.setTargetAtTime(380+lvl*260,SND.ctx.currentTime,0.1);
  }catch(_){}
}
['pointerdown','touchend','keydown','click'].forEach(function(ev){window.addEventListener(ev,sndInit,{passive:true});});
document.addEventListener('visibilitychange',function(){try{if(!SND.ctx)return;if(document.hidden)SND.ctx.suspend();else SND.ctx.resume();}catch(_){}});
document.addEventListener('click',function(e){var b=e.target;if(b&&b.tagName==='BUTTON'&&b.id!=='snd')sfx('click');});
document.getElementById('snd').onclick=function(e){e.stopPropagation();SND.muted=!SND.muted;try{localStorage.setItem('br3m',SND.muted?'1':'0');}catch(_){}sndInit();sndApply();};
sndApply();

