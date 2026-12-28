/* ---------- sound ----------
   Recordings from one-war/snd (made by tools/one-war/sound/render.py), placed left to right and near to far.
   The score is four layers that always run together; the danger on the field decides how many you hear. */
var AC=null,BUS={},BUF={},LOOPS={},MUS=[],sndMode=0,VOICES=0,LASTP={},musT=0,musL=-1;
var VARS={blast:3,shot:3,wreck:3,step:4,tread:3,wall:2},LONE=['bomb','cannon','rocket','ram','whiff','grab','plant','unbolt','hook','land','collapse','cash','warn','radio','fall','fling','steal','down','click','wave','win','lose'],BAR8=19.2;
function audio(){
  if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    var lim=AC.createDynamicsCompressor();lim.threshold.value=-14;lim.knee.value=10;lim.ratio.value=6;lim.attack.value=.003;lim.release.value=.18;lim.connect(AC.destination);
    ['fx','mus','amb'].forEach(function(k){BUS[k]=AC.createGain();BUS[k].connect(lim);});BUS.fx.gain.value=.8;BUS.mus.gain.value=.55;BUS.amb.gain.value=.5;setMode();
    var names=LONE.slice();for(var k in VARS)for(var i=1;i<=VARS[k];i++)names.push(k+i);names.forEach(function(n){getSnd(n);});
    getSnd('wind',function(){loopOn('wind',8,.5);});getSnd('motor',function(){loopOn('motor',2.4,0);});getSnd('rotor',function(){loopOn('rotor',1.6,0);});
    var left=4;for(i=0;i<4;i++)getSnd('m'+i,function(){if(!--left)musicOn();});}
  if(AC.state!=='running'&&!document.hidden)AC.resume();}
function getSnd(n,then){fetch('snd/'+n+'.mp3').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();}).then(function(b){return new Promise(function(y,x){AC.decodeAudioData(b,y,x);});}).then(function(b){BUF[n]=b;if(then)then();}).catch(function(){});}
/* loops carry a tenth of a second of overlap at each end, so the join falls inside the sound on every browser */
function looped(n,len,bus,g,t){var s=AC.createBufferSource(),v=AC.createGain();s.buffer=BUF[n];s.loop=true;s.loopStart=.1;s.loopEnd=.1+len;v.gain.value=g;s.connect(v);v.connect(BUS[bus]);s.start(t||0,.1);return {s:s,v:v};}
function loopOn(n,len,g){LOOPS[n]=looped(n,len,'amb',g);}
function musicOn(){var t=AC.currentTime+.08;for(var i=0;i<4;i++)MUS.push(looped('m'+i,BAR8,'mus',0,t));musL=-1;}
function setMode(){if(!AC)return;var t=AC.currentTime;BUS.fx.gain.setTargetAtTime(sndMode===2?0:.8,t,.05);BUS.amb.gain.setTargetAtTime(sndMode===2?0:.5,t,.05);BUS.mus.gain.setTargetAtTime(sndMode?0:.55,t,.1);}
document.addEventListener('visibilitychange',function(){if(!AC)return;if(document.hidden)AC.suspend();else AC.resume();});
/* o: x,z where it happens (left out: in your ear), v volume, r speed, gap least seconds between two of the same */
function play(n,o){o=o||{};if(!AC||AC.state!=='running'||sndMode===2||VOICES>26)return;var now=AC.currentTime,v=o.v===undefined?1:o.v,far=0,pan=0;
  if(now-(LASTP[n]||-9)<(o.gap||.045))return;
  if(o.x!==undefined){if(role==='D'){var d=OW.hyp(o.x-G.drv.x,o.z-G.drv.z);far=OW.clamp((d-4)/33,0,1);pan=OW.clamp((o.x-G.drv.x)/19,-.8,.8);v*=Math.pow(1-far,1.4);}else pan=OW.clamp(o.x/20,-.65,.65);}
  if(v<.02)return;var b=BUF[VARS[n]?n+(1+Math.floor(Math.random()*VARS[n])):n];if(!b)return;LASTP[n]=now;
  var s=AC.createBufferSource(),g=AC.createGain(),h=g;s.buffer=b;s.playbackRate.value=(o.r||1)*(o.x!==undefined?.95+Math.random()*.1:1);g.gain.value=v;s.connect(g);
  if(far>.15){var f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=9000*Math.pow(.12,far);h.connect(f);h=f;}
  if(pan&&AC.createStereoPanner){var p=AC.createStereoPanner();p.pan.value=pan;h.connect(p);h=p;}
  h.connect(BUS.fx);VOICES++;s.onended=function(){VOICES--;};s.start();}
/* the music steps back for a moment when something big goes off */
function duck(a){if(!AC||sndMode)return;var g=BUS.mus.gain,t=AC.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(.55*(1-a),t+.03);g.setTargetAtTime(.55,t+.12,.35);}
function danger(){if(!playing)return over?0:.6;if(G.tut)return 1;if(G.phase!=='wave')return 1.2;
  var n=G.E.length,w=0,i;for(i=0;i<n;i++)if(G.E[i].m==='wall'||G.E[i].m==='carry')w++;if(w||G.wall<35||n>=11)return 4;if(n>=4||G.wave===3)return 3;return 2;}
var MIX=[[.7,0,0,0],[.9,.55,0,0],[.6,1,.35,0],[.45,1,.9,.25],[.35,1,1,1]];
function soundTick(now){if(!AC||AC.state!=='running'||now-musT<120)return;musT=now;var t=AC.currentTime,i,L=danger(),k=Math.round(L);
  if(MUS.length&&k!==musL){var up=k>musL;musL=k;for(i=0;i<4;i++)MUS[i].v.gain.setTargetAtTime(MIX[k][i]*(held?.3:1),t,up?.35:1.3);}
  var d=G.drv,v=OW.hyp(d.vx,d.vz),on=playing&&!held;
  if(LOOPS.motor){LOOPS.motor.v.gain.setTargetAtTime(on&&d.st==='ok'?(role==='D'?.28+v*.085:.05+v*.012):0,t,.08);LOOPS.motor.s.playbackRate.setTargetAtTime((d.car||d.tow.length?.8:.92)+v*.055+(d.ram>0?.5:0),t,.09);}
  if(LOOPS.rotor){var b=0;for(i=0;i<G.E.length;i++)if(G.E[i].ty==='f')b=Math.max(b,role==='D'?Math.pow(Math.max(0,1-OW.hyp(G.E[i].x-d.x,G.E[i].z-d.z)/24),1.5):.35);LOOPS.rotor.v.gain.setTargetAtTime(on?b*.8:0,t,.12);}}
/* a short buzz on phones that can (Android); iPhones don't offer it to web pages */
function buzz(ms){try{if(sndMode<2&&navigator.vibrate&&matchMedia('(pointer:coarse)').matches)navigator.vibrate(ms);}catch(e){}}
