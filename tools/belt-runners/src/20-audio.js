/* ---------- sound: everything is synthesised, nothing to download ----------
   SND is the public face; auXxx names are internal. The path is: music, world and menu buses > duck > master > compressor > soft limiter. */
var SND={ctx:null,master:null,muted:false,cgMute:false,musicOff:false};
var AU={vs:[],n:0,scene:'',sec:0,S:null,old:[],r:7,resAt:-1e9,w:{lock:true,cap:false,seams:0,sec:-1},snd:{}};
try{SND.muted=localStorage.getItem('br3m')==='1';SND.musicOff=localStorage.getItem('br3mu')==='1';}catch(_){}
var AUMUS=0.72; /* the score sits under the effects */
function sndVol(){return(SND.muted||SND.cgMute)?0:0.8;}
function sndApply(){
  if(SND.master&&SND.ctx)SND.master.gain.setTargetAtTime(sndVol(),SND.ctx.currentTime,0.04);
  var b=document.getElementById('snd');if(b)b.innerHTML=(SND.muted||SND.cgMute)?'&#128263;':'&#128266;';
}
/* music on or off, remembered on this device. Returns whether music is now on. */
function sndMusic(on){SND.musicOff=!on;try{localStorage.setItem('br3mu',on?'0':'1');}catch(_){}return !!on;}
/* a context that has just been asked to resume counts as running, so the tap that wakes it is heard */
function auOk(){var c=SND.ctx;return !!c&&!SND.muted&&!SND.cgMute&&(c.state==='running'||performance.now()-AU.resAt<400);}
function sndInit(){
  try{
    if(SND.ctx){if(SND.ctx.state!=='running'&&!document.hidden){AU.resAt=performance.now();var q=SND.ctx.resume();if(q&&q.catch)q.catch(function(){});}return;}
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    var c=new AC();auGraph(c);SND.ctx=c;
    if(c.state!=='running'){AU.resAt=performance.now();var r=c.resume();if(r&&r.catch)r.catch(function(){});}
    sndApply();
  }catch(_){}
}
function auGain(v,to){var g=AU.c.createGain();g.gain.value=v;if(to)g.connect(to);return g;}
function auNoise(){var s=AU.c.createBufferSource();s.buffer=AU.nb;s.loop=true;return s;}
function auFilt(type,f,q,to){var b=AU.c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;if(to)b.connect(to);return b;}
function auOsc(type,f,to){var o=AU.c.createOscillator();o.type=type;o.frequency.value=f;if(to)o.connect(to);return o;}
function auGraph(c){
  var i,ch,d,x;AU.c=c;
  /* soft limiter: straight up to 0.6, then bends over and can never pass 0.94 */
  var sh=c.createWaveShaper(),cv=new Float32Array(2049);
  for(i=0;i<2049;i++){x=(i-1024)/1024*2;var a=Math.abs(x),y=a<0.6?a:0.6+0.34*Math.tanh((a-0.6)/0.34);cv[i]=x<0?-y:y;}
  sh.curve=cv;var pre=auGain(0.5,sh);sh.connect(c.destination);
  var cp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.knee.value=14;cp.ratio.value=3.5;cp.attack.value=0.004;cp.release.value=0.22;
  var mk=auGain(0.8,pre);cp.connect(mk);
  SND.master=auGain(sndVol(),cp);
  AU.duck=auGain(1,SND.master);AU.ui=auGain(1,SND.master);AU.fx=auGain(1,AU.duck);AU.mus=auGain(SND.musicOff?0:AUMUS,AU.duck);
  /* white noise, faded into itself at the loop so it never ticks */
  var n=c.sampleRate*2,nb=c.createBuffer(1,n,c.sampleRate);d=nb.getChannelData(0);
  for(i=0;i<n;i++)d[i]=Math.random()*2-1;AU.nb=nb;
  /* one room for everything: a synthetic 1.7 second tail, darker as it fades */
  var m=Math.floor(c.sampleRate*1.7),ir=c.createBuffer(2,m,c.sampleRate);
  for(ch=0;ch<2;ch++){d=ir.getChannelData(ch);var lp=0;for(i=0;i<m;i++){var u=i/m,k=0.55-0.45*u;lp+=((Math.random()*2-1)-lp)*k;d[i]=lp*Math.pow(1-u,2.6)*Math.min(1,i/200);}}
  var cvR=c.createConvolver();cvR.buffer=ir;var hp=auFilt('highpass',240,0.5,cvR);cvR.connect(SND.master);
  AU.rvM=auGain(0.32,hp);AU.mus.connect(AU.rvM);AU.rvF=auGain(0.16,hp);AU.fx.connect(AU.rvF);
  /* a dark echo for whistles and bells */
  var dl=c.createDelay(1);dl.delayTime.value=0.44;var fl=auFilt('lowpass',1900,0.4,null),fb=auGain(0.36,dl);dl.connect(fl);fl.connect(fb);fl.connect(auGain(0.45,AU.mus));AU.dl=dl;
  /* jetpacks: a breathy hiss over a low rumble */
  AU.thrG=auGain(0,AU.fx);AU.thrF=auFilt('bandpass',480,0.7,AU.thrG);var ns=auNoise();ns.connect(AU.thrF);ns.start();
  var rg=auGain(1.6,AU.thrG),rf=auFilt('lowpass',110,0.6,rg);ns.connect(rf);
  /* the drill: two rough motors and grit, chopped by a hammer, all pushed through a little distortion */
  AU.drG=auGain(0,AU.fx);var ds=c.createWaveShaper(),dc=new Float32Array(513);for(i=0;i<513;i++){x=(i-256)/256;dc[i]=Math.tanh(x*2.6)*0.7;}ds.curve=dc;
  AU.drF=auFilt('lowpass',900,1.4,AU.drG);ds.connect(AU.drF);var hm=auGain(0.6,ds);
  AU.dr1=auOsc('sawtooth',66,auGain(0.34,hm));AU.dr2=auOsc('square',99,auGain(0.16,hm));AU.dr1.start();AU.dr2.start();
  AU.drN=auFilt('bandpass',1500,0.9,auGain(0.9,hm));var dn=auNoise();dn.connect(AU.drN);dn.start(0,0.7);
  AU.drH=auOsc('triangle',17,auGain(0.38,hm.gain));AU.drH.start();
  /* the sung note of the bit in the rock, which is what climbs as the seam gives */
  AU.drS=auOsc('triangle',220,auGain(0.16,AU.drG));AU.drS.start();
}
/* move a knob only when it has really changed, so automation never piles up */
function auSet(par,v,tc){var o=par._v;if(o!==undefined&&Math.abs(v-o)<=Math.abs(o)*0.004+1e-5)return;par._v=v;par.setTargetAtTime(v,SND.ctx.currentTime,tc||0.05);}

/* ---------- one-shot building blocks: every note starts and ends at silence ---------- */
function auEnv(g,t0,a,v,dur){var p=g.gain;v=Math.max(0.0002,v);p.setValueAtTime(0,t0);p.linearRampToValueAtTime(v,t0+a);p.exponentialRampToValueAtTime(v*0.002,t0+Math.max(a+0.01,dur));p.linearRampToValueAtTime(0,t0+Math.max(a+0.01,dur)+0.012);}
function auRun(o,g,t0,t1,off){AU.n++;if(off!==undefined)o.start(t0,off);else o.start(t0);o.stop(t1);o.onended=function(){AU.n--;try{g.disconnect();}catch(_){}};}
function auT(to,f,dur,type,vol,f1,dly,atk){
  var t0=Math.max(AU.t0||0,SND.ctx.currentTime)+(dly||0),g=auGain(0,to),o=auOsc(type||'sine',f,g);
  if(f1){o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(Math.max(18,f1),t0+dur);}
  auEnv(g,t0,atk||0.004,vol,dur);auRun(o,g,t0,t0+dur+0.03);return o;
}
function auB(to,dur,vol,f0,f1,q,type,dly,atk){
  var t0=Math.max(AU.t0||0,SND.ctx.currentTime)+(dly||0),g=auGain(0,to),b=auFilt(type||'bandpass',f0,q||1,g),s=auNoise();
  b.frequency.setValueAtTime(f0,t0);b.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t0+dur);
  s.connect(b);auEnv(g,t0,atk||0.003,vol,dur);auRun(s,g,t0,t0+dur+0.03,Math.random()*1.5);
}
/* struck metal or glass: one oscillator bending another */
function auM(to,f,ratio,idx,dur,vol,dly,atk){
  var t0=Math.max(AU.t0||0,SND.ctx.currentTime)+(dly||0),g=auGain(0,to),o=auOsc('sine',f,g),mg=auGain(0,o.frequency),m=auOsc('sine',f*ratio,mg);
  mg.gain.setValueAtTime(f*idx,t0);mg.gain.exponentialRampToValueAtTime(f*idx*0.02+0.01,t0+dur*0.6);
  auEnv(g,t0,atk||0.003,vol,dur);m.start(t0);m.stop(t0+dur+0.03);auRun(o,g,t0,t0+dur+0.03);
}

/* ---------- effects ---------- */
/* louder when it happens near you */
function nearV(x,z){var m=ME();if(!m||x===undefined)return 1;return Math.max(0.18,1-Math.hypot(x-m.pos.x,z-m.pos.z)/42);}
/* the note `d` steps up the sector's own scale, so effects are in tune with the music */
function auNote(d,oct){var A=AUS[AU.sec],n=A.mode.length,o=Math.floor(d/n);return 440*Math.pow(2,(A.root+A.mode[d-o*n]+12*(o+(oct||0))-69)/12);}
var AUUI={click:1,buy:1,deny:1,coin:1,star1:1,star2:1,star3:1};
/* how close together repeats may come, in seconds */
var AUGAP={tick:0.5,seam:0.25,clamp:1,coin:0.035,free:0.5,win:1,lose:1,start:0.3,warn:0.12,click:0.04,drill:0.25};
/* each effect draws on `o`, its own output; k is a small random change of pitch */
var SFX={
  click:function(o,k){auT(o,740*k,0.06,'triangle',0.2,520*k);auB(o,0.02,0.1,3800,2600,1);},
  start:function(o){auB(o,0.8,0.13,260,1900,0.8,'bandpass',0,0.3);[0,2,4].forEach(function(d,i){auM(o,auNote(d,1),2,0.7,0.5,0.13,0.1+i*0.11);});},
  fire:function(o,k){auB(o,0.16,0.4,3400*k,700,1.6);auT(o,620*k,0.13,'triangle',0.26,150);auT(o,1900*k,0.05,'square',0.03,900);},
  attach:function(o,k){auT(o,130*k,0.2,'sine',0.5,50);auB(o,0.06,0.34,1900*k,900,2);auM(o,410*k,1.41,1.4,0.28,0.1);},
  crunch:function(o,k){auB(o,0.42,0.62,1000*k,130,0.8,'lowpass');auT(o,78*k,0.3,'sine',0.36,36);[0.05,0.1,0.17].forEach(function(d,i){auB(o,0.05,0.24-i*0.05,(1700-i*350)*k,700,2.5,'bandpass',d+Math.random()*0.03);});},
  thump:function(o,k){auT(o,112*k,0.26,'sine',0.55,42);auB(o,0.12,0.4,620*k,160,0.9,'lowpass');auM(o,430*k,1.41,1,0.09,0.2);},
  ping:function(o,k){auM(o,auNote(4,2)*k,2.76,0.7,0.7,0.19);auT(o,auNote(7,2)*k,0.45,'sine',0.07);auB(o,0.02,0.12,5200,3800,1);},
  snap:function(o,k){auB(o,0.08,0.42,4800*k,1300,1.4);auT(o,1100*k,0.14,'sawtooth',0.09,190);auT(o,260*k,0.16,'triangle',0.2,90);},
  clang:function(o,k){auM(o,176*k,1.41,2.6,1.0,0.26);auM(o,293*k,2.31,1.5,0.7,0.13);auB(o,0.16,0.36,2300*k,520,1.2);auT(o,70*k,0.25,'sine',0.3,45);},
  warn:function(o){auM(o,587,1,0.9,0.13,0.15);auM(o,466,1,0.9,0.18,0.15,0.15);},
  /* the diamond bursts out: a boom, then the chord of the sector opening upwards */
  free:function(o,k){auT(o,74,0.9,'sine',0.6,27);auB(o,0.7,0.24,400,3600,0.7,'bandpass',0.02,0.06);
    [0,2,4,7,9,11].forEach(function(d,i){auM(o,auNote(d+4,1),i%2?3:2,0.8,1.1-i*0.05,0.13,0.12+i*0.075);});},
  win:function(o){[[4,0],[4,0.14],[7,0.28],[9,0.42],[11,0.56],[14,0.78]].forEach(function(a,i){auM(o,auNote(a[0],1),1,1.1,i===5?1.6:0.4,0.17,a[1],0.01);auT(o,auNote(a[0],0),i===5?1.2:0.3,'triangle',0.15,0,a[1],0.01);});
    [0,2,4].forEach(function(d){auT(o,auNote(d,0),1.7,'triangle',0.1,0,0.78,0.02);});auT(o,auNote(0,-1),1.4,'triangle',0.24,0,0.78,0.01);},
  /* a tired slide down, and a bump at the bottom */
  lose:function(o){[[5,0],[4,0.26],[3,0.52]].forEach(function(a){var f=auNote(a[0],0);auT(o,f,0.26,'triangle',0.24,f*0.955,a[1],0.02);auT(o,f*2,0.22,'triangle',0.13,f*1.9,a[1],0.02);});
    var g=auNote(1,0);auT(o,g,0.95,'triangle',0.26,g*0.72,0.78,0.02);auT(o,g*2,0.8,'triangle',0.13,g*1.44,0.78,0.02);auT(o,90,0.3,'sine',0.4,38,1.62);},
  /* the bit biting: a short clatter as contact begins; the motor itself is continuous */
  drill:function(o,k){auB(o,0.1,0.3,2300*k,900,1.6);auB(o,0.07,0.2,3100*k,1400,2,'bandpass',0.05);auT(o,150*k,0.12,'triangle',0.24,82);},
  /* a crack, one step higher for each seam already gone */
  seam:function(o){var n=Math.max(1,AU.w.seams),d=[0,2,4,7,9][Math.min(4,n-1)];auB(o,0.05,0.46,5200,1600,1);auB(o,0.22,0.28,1500,300,1,'bandpass',0.03);auT(o,130+n*14,0.2,'sine',0.34,52);
    auM(o,auNote(d,1),2,1.3,0.75,0.24,0.03);auM(o,auNote(d+4,1),2,0.8,0.6,0.13,0.1);},
  clamp:function(o){auT(o,96,0.4,'sine',0.52,40);auB(o,0.08,0.38,1500,600,1.5);auM(o,147,1.41,2,0.7,0.2);auB(o,0.55,0.16,2600,700,0.8,'bandpass',0.12,0.05);auT(o,84,0.3,'sine',0.42,42,0.34);auB(o,0.06,0.3,1900,800,1.5,'bandpass',0.34);auM(o,220,1.41,1.2,0.5,0.1,0.34);},
  star1:function(o){auStar(o,0);},star2:function(o){auStar(o,2);},star3:function(o){auStar(o,4);[7,9,11,14].forEach(function(d,i){auM(o,auNote(d,2),2,0.4,0.7,0.06,0.12+i*0.06);});},
  coin:function(o,k){auM(o,1180*k,2,0.5,0.09,0.15);auM(o,1575*k,2,0.5,0.24,0.15,0.055);},
  buy:function(o){auB(o,0.05,0.24,2400,1200,1.4);auT(o,200,0.09,'triangle',0.24,130);[0,4,7].forEach(function(d,i){auM(o,auNote(d,1),2,0.7,0.36,0.15,0.07+i*0.07);});},
  deny:function(o){[[392,0,0.1],[294,0.12,0.17]].forEach(function(a){auT(o,a[0],a[2],'triangle',0.22,a[0]*0.92,a[1],0.006);auM(o,a[0]*1.5,1.41,0.8,a[2]*0.7,0.08,a[1]);});},
  /* the last ten seconds: a clock that rises over the final three */
  tick:function(o){var l=AU.w.sec;auB(o,0.025,0.22,l%2?2600:2100,1500,2.4);auT(o,l<=3?auNote(7,1):(l%2?860:690),l<=3?0.16:0.05,'triangle',l<=3?0.24:0.16);},
  steam:function(o,k){auB(o,0.95,0.42,2600*k,1300,0.6,'bandpass',0,0.05);auB(o,0.7,0.2,6200*k,3800,0.7,'bandpass',0.02,0.03);auT(o,95*k,0.35,'sine',0.26,50);},
  zap:function(o,k){for(var i=0;i<5;i++)auB(o,0.045,0.42-i*0.05,(4200-i*420)*k,1500,2,'bandpass',i*0.045+Math.random()*0.02);auT(o,1500*k,0.2,'sawtooth',0.13,110);auT(o,118*k,0.24,'square',0.09,60);}
};
/* the three stars climb the home chord, each a little fuller than the last */
function auStar(o,d){auM(o,auNote(d,2),2,0.8,0.9,0.19);auM(o,auNote(d,1),1,0.7,0.6,0.13);auB(o,0.03,0.1,6000,4200,1);}
function sfx(n,x,z){
  try{
    var F=SFX[n];if(!F||!auOk())return;
    var now=SND.ctx.currentTime,L=AU.snd[n],i,v,same=0,nv=nearV(x,z),low=null;
    if(L!==undefined&&now-L<(AUGAP[n]||0.05))return;AU.snd[n]=now;auSec();auSweep(now);
    /* at most 3 of a kind and 10 in all: the oldest gives way */
    for(i=0;i<AU.vs.length;i++){v=AU.vs[i];if(v.cut)continue;if(v.n===n){if(!same)low=v;same++;}}
    if(same>=3)auCut(low,now);
    if(AU.vs.length>=10)for(i=0;i<AU.vs.length;i++)if(!AU.vs[i].cut){auCut(AU.vs[i],now);break;}
    var out=auGain(nv*(AULEV[n]||1)),dst=AUUI[n]?AU.ui:AU.fx,last=out;
    if(x!==undefined&&SND.ctx.createStereoPanner){var m=ME(),pn=SND.ctx.createStereoPanner(),dx=m?x-m.pos.x:0,dz=m?z-m.pos.z:0;
      pn.pan.value=Math.max(-0.6,Math.min(0.6,(dx*Math.cos(camYaw)-dz*Math.sin(camYaw))/18));out.connect(pn);last=pn;}
    last.connect(dst);AU.t0=now+0.004;AU.vs.push({n:n,g:out,l:last,end:now+2.9});
    F(out,1+(Math.random()-0.5)*0.09);AU.t0=0;
  }catch(_){AU.t0=0;}
}
/* trims found by measuring every effect: see audio.js */
var AULEV={fire:1.3,snap:1.45,attach:1.05,drill:1.3,zap:1.6,steam:0.72,crunch:1.1,clamp:0.95,free:0.9,win:0.95,lose:0.8,click:1.25,coin:0.9,buy:0.9,tick:1.15,warn:1.9,star1:1,star2:0.85,star3:1.05,ping:0.85,start:0.9};
function auCut(v,now){v.cut=true;v.g.gain.setTargetAtTime(0,now,0.012);v.end=now+0.08;}
function auSweep(now){for(var i=AU.vs.length-1;i>=0;i--)if(now>AU.vs[i].end){try{AU.vs[i].l.disconnect();AU.vs[i].g.disconnect();}catch(_){}AU.vs.splice(i,1);}
  for(i=AU.old.length-1;i>=0;i--)if(now>AU.old[i].end){try{AU.old[i].out.disconnect();}catch(_){}AU.old.splice(i,1);}}
function auSec(){var s=0;try{s=state==='menu'?0:(LV.sec||0);}catch(_){}AU.sec=AUS[s]?s:0;}

/* ---------- the score ----------
   Three sectors, three keys, metres and sets of instruments. A tune of eight bars is only ever sketched; which harmony, which half of
   the tune and which voices are present changes phrase by phrase, with rests, so it does not come round the same way for a long time.
   Drilling adds a low ostinato; the diamond breaking free lifts everything a fifth; reaching the ship brings it home again.
   Notes are [bar, sixteenth, scale step, length in sixteenths]. Chords are scale steps, one to a bar. */
var AUS=[
  {root:50,mode:[0,2,4,5,7,9,10],bl:16,bpm:80,sw:0.16,ext:8,acc:[0,8],pah:[4,12],kind:0,lead:0,cut:820,
   prog:[[0,0,6,3,0,4,3,0],[5,3,0,0,5,3,6,6],[3,0,3,0,1,3,6,0],[0,6,3,0,5,6,3,0]],
   dr:'x...x.o.x..ox.o.',
   mel:[[[0,0,4,6],[0,6,5,2],[0,8,4,6],[1,0,2,11],[2,4,1,3],[2,8,4,3],[2,12,3,3],[3,0,3,11],[4,0,4,6],[4,6,5,2],[4,8,7,7],[5,0,6,4],[5,4,5,8],[6,0,5,5],[6,6,4,2],[6,8,3,6],[7,0,0,12]],
        [[0,4,5,4],[0,8,7,6],[1,0,5,10],[2,4,4,4],[2,8,2,6],[3,2,0,10],[4,4,5,4],[4,8,7,4],[4,12,8,4],[5,0,7,10],[6,4,6,4],[6,8,4,6],[7,2,1,10]]]},
  {root:54,mode:[0,2,4,6,7,9,11],bl:12,bpm:76,sw:0,ext:8,acc:[0],pah:[4,8],kind:1,lead:1,cut:1500,
   prog:[[0,0,1,1,5,4,1,0],[5,5,1,0,2,5,4,4],[0,4,5,1,0,4,1,1],[4,1,0,0,5,2,1,0]],
   dr:'x..x..x.x.o.',
   mel:[[[0,0,4,8],[0,8,3,4],[1,0,2,10],[2,0,3,8],[2,8,5,4],[3,0,1,10],[4,0,7,8],[4,8,5,4],[5,0,4,10],[6,4,3,4],[6,8,1,4],[7,0,0,12]],
        [[0,4,9,8],[1,4,7,8],[2,0,8,6],[2,6,7,6],[3,0,4,12],[5,4,7,8],[6,0,6,6],[6,6,4,6],[7,0,1,12]]]},
  {root:48,mode:[0,1,3,5,7,8,10],bl:14,bpm:84,sw:0,ext:0,acc:[0,8],pah:[4,12],kind:2,lead:2,cut:560,
   prog:[[0,0,1,0,0,5,1,0],[3,3,0,0,5,6,1,0],[0,6,5,1,0,3,1,0],[5,1,0,0,3,5,6,0]],
   dr:'x...x.o.x.xo.o',
   mel:[[[0,0,0,3],[0,4,2,3],[0,8,4,5],[1,0,3,4],[1,4,2,8],[2,0,1,10],[3,4,0,8],[4,0,0,3],[4,4,2,3],[4,8,4,5],[5,0,5,8],[6,0,3,4],[6,4,1,8],[7,0,0,12]],
        [[0,0,5,6],[0,8,3,5],[1,0,3,10],[2,4,2,4],[2,8,0,5],[4,0,7,6],[4,8,5,5],[5,0,6,10],[6,0,3,6],[6,8,1,5],[7,0,0,12]]]}
];
function auR(){AU.r=(AU.r*16807)%2147483647;return AU.r/2147483647;}
/* the game says what is going on: 'menu', 'play', 'won' or 'lost', and which sector */
function sndScene(name,sec){
  if(name===AU.scene&&name==='menu')return;
  AU.scene=name;AU.want=name==='menu'?0:(AUS[sec]?sec:0);auScene();
}
function auScene(){
  if(!SND.ctx)return;
  var c=SND.ctx,now=c.currentTime,o=AU.S;
  if(o){o.out.gain.cancelScheduledValues(now);o.out.gain.setTargetAtTime(0,now,AU.scene==='play'?0.25:0.4);o.end=now+3.2;AU.old.push(o);}
  auSweep(now);
  var S={name:AU.scene,A:AUS[AU.want||0],out:auGain(0,AU.mus),L:{},lv:{},step:0,ph:-1,tr:0,next:now+(AU.scene==='menu'||AU.scene==='play'?0.25:2.5),lead:false};
  S.out.gain.setTargetAtTime(1,now,S.name==='menu'?0.8:0.2);
  ['base','drill','haul','urg','lead'].forEach(function(k){S.lv[k]=k==='base'||k==='lead'?1:0;S.L[k]=auGain(S.lv[k],S.out);});
  AU.S=S;AU.w={lock:true,cap:false,seams:0,sec:-1};AU.r=(AU.r+Math.floor(Math.random()*99991))%2147483646+1;
}
function auHz(S,d,oct){var A=S.A,n=A.mode.length,o=Math.floor(d/n);return 440*Math.pow(2,(A.root+S.tr+A.mode[d-o*n]+12*(o+(oct||0))-69)/12);}
function auLog(tm,k,f,dur){if(AU.log)AU.log.push([tm,k,f,dur]);}
/* slow chords: soft on, soft off */
function auPad(S,to,tm,fs,dur,vol,cut){
  var g=auGain(0,to),f=auFilt('lowpass',cut,0.5,g),p=g.gain,a=Math.min(1.4,dur*0.35);
  p.setValueAtTime(0,tm);p.linearRampToValueAtTime(vol,tm+a);p.setValueAtTime(vol,tm+dur-0.3);p.linearRampToValueAtTime(0,tm+dur+0.7);
  f.frequency.setValueAtTime(cut*0.6,tm);f.frequency.linearRampToValueAtTime(cut,tm+dur*0.6);f.frequency.linearRampToValueAtTime(cut*0.5,tm+dur+1.1);
  fs.forEach(function(h,i){for(var j=0;j<2;j++){var o=auOsc(S.A.kind===2?'sawtooth':'triangle',h,f);o.detune.value=j?5:-5;auRun(o,i===0&&!j?g:o,tm,tm+dur+1.15);}auLog(tm,'pad',h,dur);});
}
/* plucks, by sector: a dusty string, struck glass, a dull pipe */
function auPluck(S,to,tm,f,dur,vol,echo){
  if(AU.n>70)return;
  var g=auGain(0,to),o,m,mg,k=S.A.kind;if(echo)g.connect(AU.dl);
  if(k===0){var b=auFilt('lowpass',f*6,0.8,g);b.frequency.setValueAtTime(Math.min(6000,f*6),tm);b.frequency.exponentialRampToValueAtTime(f*1.3,tm+dur*0.5);o=auOsc('triangle',f,b);m=auOsc('sawtooth',f*2,auGain(0.2,b));}
  else{mg=auGain(0,null);o=auOsc('sine',f,g);mg.connect(o.frequency);m=auOsc('sine',f*(k===1?3:1.41),mg);mg.gain.setValueAtTime(f*(k===1?0.5:1.1),tm);mg.gain.exponentialRampToValueAtTime(0.5,tm+dur*0.5);}
  auEnv(g,tm,k===0?0.005:0.004,vol,dur);m.start(tm);m.stop(tm+dur+0.03);auRun(o,g,tm,tm+dur+0.03);auLog(tm,'pluck',f,dur);
}
function auBass(S,to,tm,f,dur,vol){
  var g=auGain(0,to),b=auFilt('lowpass',Math.min(1100,f*7),0.7,g),o=auOsc('triangle',f,b),s=auOsc('square',f,auGain(0.24,b));
  var p=g.gain;p.setValueAtTime(0,tm);p.linearRampToValueAtTime(vol,tm+0.012);p.exponentialRampToValueAtTime(vol*0.45,tm+dur*0.8);p.linearRampToValueAtTime(0,tm+dur+0.05);
  s.start(tm);s.stop(tm+dur+0.07);auRun(o,g,tm,tm+dur+0.07);auLog(tm,'bass',f,dur);
}
function auKnock(to,tm,f,vol,noise){
  var g=auGain(0,to);auEnv(g,tm,0.002,vol,noise?0.05:0.09);
  if(noise){var b=auFilt('bandpass',f,1.2,g),s=auNoise();s.connect(b);auRun(s,g,tm,tm+0.08,Math.random()*1.5);}
  else{var o=auOsc('sine',f,g);o.frequency.setValueAtTime(f*1.6,tm);o.frequency.exponentialRampToValueAtTime(f,tm+0.03);auRun(o,g,tm,tm+0.13);}
}
/* the tune: a worker whistling, a glass flute, or a low reed. Each note slides in from the last. */
function auLead(S,to,tm,f,dur,vol){
  var c=SND.ctx,k=S.A.lead,g=auGain(0,to),o,v,vg,p=g.gain,pf=S.lf&&tm-S.lt<0.5?S.lf:f*(k===2?0.97:0.94),x=g;g.connect(AU.dl);
  if(k===2)x=auFilt('lowpass',f*3.2,1.2,g);
  o=auOsc(k===2?'square':'sine',f,x);o.frequency.setValueAtTime(pf,tm);o.frequency.exponentialRampToValueAtTime(f,tm+0.07);
  vg=auGain(0,o.detune);v=auOsc('sine',k===1?4.2:5.3,vg);vg.gain.setValueAtTime(0,tm);vg.gain.linearRampToValueAtTime(k===2?9:22,tm+Math.min(0.9,dur));
  var a=k===1?0.12:0.05;p.setValueAtTime(0,tm);p.linearRampToValueAtTime(vol,tm+a);p.setTargetAtTime(vol*0.7,tm+a,0.4);p.setTargetAtTime(0,tm+dur*0.9,0.07);
  v.start(tm);v.stop(tm+dur+0.7);auRun(o,g,tm,tm+dur+0.7);
  if(k===0){var b=auFilt('bandpass',f*1.02,5,auGain(0.16,g)),s=auNoise();s.connect(b);s.start(tm,Math.random());s.stop(tm+dur+0.7);}
  else if(k===1){var h=auOsc('sine',f*2,auGain(0.18,g));h.start(tm);h.stop(tm+dur+0.7);}
  S.lf=f;S.lt=tm+dur;auLog(tm,'lead',f,dur);
}
/* a new phrase: pick the harmony, the tune and who plays */
function auPhrase(S){
  S.ph++;var n=S.ph,r=auR();
  S.prog=S.A.prog[n===0?0:(n%4===0?0:1+Math.floor(auR()*3))];S.m=S.A.mel[n%2];S.pat=Math.floor(auR()*4);S.inv=Math.floor(auR()*3);
  S.rest=n%4===3;                                   /* every fourth phrase is a breath */
  S.half=r<0.3?1:(r<0.5?2:0);                       /* sometimes only the first or second half of the tune */
  if(S.name==='menu'){S.lead=n%3!==2;if(!n)S.half=1;}
  else if(S.name==='play')S.lead=S.free?!S.rest:n%3===2;
  else S.lead=S.name==='won'&&n%3===1;
}
/* long notes of the tune lean on a chord note, whatever the harmony underneath */
function auFit(d,ch){var n=7,best=d,bd=9;for(var e=d-1;e<=d+1;e++){var q=((e-ch)%n+n)%n;if((q===0||q===2||q===4)&&Math.abs(e-d)<bd){bd=Math.abs(e-d);best=e;}}return best;}
var AUPAT=[[0,4,2],[6,2,4],[0,6,8],[4,2,7]];
/* a note a semitone away from the chord moves on to it */
function auSafe(S,d,ch){var M=S.A.mode,a=M[(d%7+7)%7];for(var q=0;q<5;q+=2){var i=(a-M[(ch+q)%7]+12)%12;if(i===1||i===11)return auFit(d,ch);}return d;}
function auStep(S,tm){
  var A=S.A,bl=A.bl,st=S.step%bl,bar=Math.floor(S.step/bl)%8,L=S.L,nm=S.name,play=nm==='play',i,e,m;
  if(st===0&&bar===0)auPhrase(S);
  var six=S.six,ch=S.prog[bar],acc=A.acc.indexOf(st),quiet=nm==='lost';
  if(nm==='won'||quiet)ch=[0,0,3,3,0,0,quiet?3:4,0][bar];
  if(!play)ch=nm==='menu'?S.prog[bar-bar%2]:ch;
  /* pads: two bars to a chord in the open scenes, one in play; silence at the end of a resting phrase */
  var pl=play?1:2;
  if(st===0&&bar%pl===0&&!(S.rest&&bar>=6)&&!(quiet&&bar%4>1)){
    var v=[0,2,4].map(function(q,j){return ch+q+(j<S.inv?7:0);});
    /* add the ninth only where it does not rub against its neighbours */
    if(A.ext&&!quiet){var n9=(A.mode[(ch+1)%7]-A.mode[ch%7]+12)%12,n3=(A.mode[(ch+2)%7]-A.mode[(ch+1)%7]+12)%12;if(n9===2&&n3!==1)v.push(ch+A.ext);}
    auPad(S,L.base,tm,v.map(function(d){while(d>11)d-=7;return auHz(S,d,0);}),six*bl*pl-0.15,(play?0.021:0.024)*(A.kind===2?0.7:1),A.cut*(S.free?1.7:1.3));
  }
  /* a slow heartbeat at the bottom */
  if(st===0&&(play||bar%2===0)&&!(S.rest&&bar>=6))auBass(S,L.base,tm,auHz(S,ch%7,-1),six*bl*(play?0.5:0.8),play?0.11:0.085);
  if(play&&acc>=0&&!S.rest)auKnock(L.base,tm,A.kind===2?62:74,0.10,false);
  /* scattered plucks: never the same two bars running, often nothing at all */
  if(st%2===0&&(play?!S.free:true)){
    var pr=(play?0.2:0.2)*(st%4===0?1.4:0.7)*(S.rest?0.4:1)*(quiet?0.5:1);
    if(auR()<pr){var pt=AUPAT[S.pat];auPluck(S,L.base,tm,auHz(S,auSafe(S,ch+pt[Math.floor(auR()*3)],ch),A.kind===1?1:(auR()<0.3?1:0)+0),0.9+auR()*0.9,0.075+auR()*0.04,true);}
  }
  /* the tune */
  if(S.lead)for(i=0;i<S.m.length;i++){m=S.m[i];if(m[0]!==bar||m[1]!==st)continue;if(S.half===1&&bar>3||S.half===2&&bar<4)continue;
    e=m[3]>=5||st===0?auFit(m[2],ch):auSafe(S,m[2],ch);auLead(S,L.lead,tm,auHz(S,e,A.lead===0?1:(A.lead===1?1:0)),m[3]*six*0.94,(A.lead===2?0.07:0.075)*(S.free?1:0.72));}
  if(!play)return;
  /* drilling: a low figure that fills in as the seams give way */
  if(S.lv.drill>0.02){var c=A.dr.charAt(st),pc=S.pct||0;
    if(c==='x'||(c==='o'&&pc>0.35)){auBass(S,L.drill,tm,auHz(S,(ch%7)+(c==='o'?4:(st===A.acc[A.acc.length-1]&&st?7:0)),-1),six*1.5,0.12);auKnock(L.drill,tm,c==='x'?1300:1900,c==='x'?0.07:0.04,true);}
    if(pc>0.6&&st%2===0)auPluck(S,L.drill,tm,auHz(S,ch+[0,4,2,7][(st/2)%4],0),0.22,0.035+0.03*pc,false);
    if(acc>=0)auKnock(L.drill,tm,58,0.2,false);}
  /* hauling: oom-pah, with the off-beats getting busier as the diamond gathers speed */
  if(S.lv.haul>0.02){var sp=S.sp||0;
    if(acc>=0){auBass(S,L.haul,tm,auHz(S,(ch%7)+(acc?4:0)-(acc&&ch%7>3?7:0),-1),six*2.4,0.15);auKnock(L.haul,tm,60,0.22,false);}
    if(A.pah.indexOf(st)>=0){for(i=0;i<3;i++)auPluck(S,L.haul,tm,auHz(S,(ch%7)+i*2,0),0.26,0.05,false);auKnock(L.haul,tm,2300,0.045,true);}
    if(st%2===0&&sp>0.25)auKnock(L.haul,tm,5200,0.012+0.02*sp,true);
    if(sp>0.5&&st%4===2)auPluck(S,L.haul,tm,auHz(S,ch+[4,7,9,7][(st>>2)%4],0),0.3,0.045,false);}
  /* running out of time */
  if(S.lv.urg>0.02){
    if(st%2===0)auPluck(S,L.urg,tm,auHz(S,ch+(st%4?4:7),0),0.16,0.1,false);
    if(st%4===0){auKnock(L.urg,tm,56,0.24,false);auKnock(L.urg,tm+six,52,0.13,false);}
    if(st%2===1)auKnock(L.urg,tm,3600,0.02,true);}
}
/* write the next quarter of a second */
function auPump(){
  var S=AU.S,now=SND.ctx.currentTime;if(!S||SND.musicOff){if(S)S.next=Math.max(S.next,now+0.1);return;}
  if(S.next<now-0.02)S.next=now+0.03;
  while(S.next<now+0.25){
    var six=S.six=60/S.A.bpm/4/(S.name!=='play'?0.88:(S.free?1.07:1)*(S.urg?1.1:1));
    auStep(S,S.next+(S.step%2?six*S.A.sw:0));S.next+=six;S.step++;
  }
}
/* listen to the game and turn the layers up and down */
function auWatch(){
  var S=AU.S,w=AU.w,i,p,n=0,ndr=0,on=0,m=ME(),inPlay=state==='play';if(!S)return;
  function lay(k,v,tc){S.lv[k]=v;auSet(S.L[k].gain,v,tc);}
  if(!inPlay||S.name!=='play')return;
  for(i=0;i<SEAM.length;i++)if(SEAM[i].pr>=1)n++;
  for(i=0;i<players.length;i++){p=players[i];if(p.respawn>0)continue;if(D.lock&&p.drill>=0)ndr=Math.max(ndr,p===m?1:0.55);if(p.rope&&p.rope.type==='d')on=Math.max(on,p===m?1:0.6);}
  if(NET.role==='client'&&D.onD)on=Math.max(on,0.6);
  if(n>w.seams){w.seams=n;if(n<SEAM.length||D.lock)sfx('seam',SEAM[0].x,SEAM[0].z);}
  if(!D.lock&&w.lock){w.lock=false;S.free=true;S.tr=S.A.kind===2?5:7;S.ph=0;S.step=0;S.next=SND.ctx.currentTime+0.42;}
  var cap=D.cap||(NET.role==='client'&&!D.lock&&!D.falling&&Math.hypot(D.pos.x-SH.x,D.pos.z-SH.z)<dockR());
  if(cap&&!w.cap){w.cap=true;sfx('clamp',SH.x,SH.z);}
  var left=LV.limit>0?LV.limit-t:1e9;S.urg=left<15&&!cap;S.pct=drillPct();
  S.sp=D.lock?0:Math.min(1,Math.hypot(D.vel.x,D.vel.z)/4);
  if(left<=10&&left>0&&!cap){i=Math.ceil(left);if(i!==w.sec){w.sec=i;sfx('tick');}}
  lay('drill',D.lock?(ndr>0?ndr:(S.pct>0?0.22:0)):0,0.18);
  lay('haul',D.lock||D.falling?0:Math.max(on*0.75+S.sp*0.25,0.3),0.25);
  lay('urg',S.urg?1:0,0.5);lay('base',D.falling?0.5:1,0.3);
}
function sndFrame(dt){
  try{
    var c=SND.ctx;if(!c||c.state!=='running'||!AU.duck)return;
    var lvl=0,i,p,m=ME(),dl0=0,q=null,ld=0,slip=0,now=c.currentTime;auSweep(now);
    auSet(AU.duck.gain,PAUSED?0.03:1,0.06);auSet(AU.mus.gain,SND.musicOff?0:AUMUS,0.12);
    if(SND.muted||SND.cgMute){if(AU.S)AU.S.next=Math.max(AU.S.next,now+0.1);}
    else{
      if(!AU.S){if(!AU.scene){AU.scene=state;AU.want=state==='menu'?0:(LV.sec||0);}auScene();}
      auWatch();auPump();
    }
    if(state==='play'&&!PAUSED)for(i=0;i<players.length;i++){
      p=players[i];if(p.respawn>0)continue;var me=p===m;
      if(p.thrusting)lvl+=me?1:0.3;
      if(D.lock&&p.drill>=0&&SEAM[p.drill]){var v=me?1:0.4*nearV(p.pos.x,p.pos.z);if(v>dl0){dl0=v;q=SEAM[p.drill];ld=p.input?Math.min(1,Math.hypot(p.input.x,p.input.z)):0.8;
        var rl=Math.hypot(p.pos.x,p.pos.z)||1;slip=Math.min(1,Math.abs(-p.vel.x*p.pos.z+p.vel.z*p.pos.x)/rl/3);}}
    }
    lvl=Math.min(1,lvl);if(dl0>0&&!AU.wasDr&&q)sfx('drill',q.x,q.z);AU.wasDr=dl0>0;
    auSet(AU.thrG.gain,lvl*(dl0?0.055:0.12),0.07);auSet(AU.thrF.frequency,400+lvl*260,0.1);
    /* leaning in loads the motor: it sags, growls and hammers harder. Sliding off the seam lets it race. */
    if(q){var pr=q.pr,wob=1+0.025*Math.sin(now*9.1)+0.018*Math.sin(now*23.7),f=(76-ld*16+pr*38+slip*24)*wob;
      auSet(AU.dr1.frequency,f,0.03);auSet(AU.dr2.frequency,f*1.503,0.03);auSet(AU.drS.frequency,f*(3+pr*2),0.04);
      auSet(AU.drH.frequency,13+pr*12+slip*6,0.05);auSet(AU.drF.frequency,650+pr*1500+slip*500,0.05);auSet(AU.drN.frequency,1100+pr*1900,0.05);}
    auSet(AU.drG.gain,dl0*(0.15+0.05*ld),dl0?0.03:0.05);
  }catch(e){if(AU.dbg)throw e;}
}
/* a gesture starts or wakes the sound (touchend and click are the ones iPhones accept) */
['pointerdown','pointerup','touchend','keydown','click'].forEach(function(ev){window.addEventListener(ev,sndInit,{passive:true,capture:true});});
document.addEventListener('visibilitychange',function(){try{if(!SND.ctx)return;var q=document.hidden?SND.ctx.suspend():SND.ctx.resume();if(q&&q.catch)q.catch(function(){});}catch(_){}});
document.addEventListener('click',function(e){var b=e.target;b=b&&b.closest?b.closest('button'):b;if(b&&b.tagName==='BUTTON'&&b.id!=='snd')sfx('click');});
document.getElementById('snd').onclick=function(e){e.stopPropagation();SND.muted=!SND.muted;try{localStorage.setItem('br3m',SND.muted?'1':'0');}catch(_){}sndInit();sndApply();};
sndApply();
