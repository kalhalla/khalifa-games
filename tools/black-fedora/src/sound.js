// Every sound is made here with the Web Audio API: guns, blasts, glass, doses, and an original lounge tune that picks up a drum kit in a fight.
let A=null,out,mus,noise,on=true,next=0,step=0,heat=0
const now=()=>A.currentTime
export const sound={
 start(){if(A){A.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;A=new C;const cp=A.createDynamicsCompressor();cp.threshold.value=-14;cp.ratio.value=8;out=A.createGain();out.gain.value=on?.8:0;out.connect(cp);cp.connect(A.destination);mus=A.createGain();mus.gain.value=.34;mus.connect(out)
  noise=A.createBuffer(1,A.sampleRate*2,A.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;next=now()+.1;setInterval(tick,60)},
 mute(v){on=!v;if(out)out.gain.setTargetAtTime(on?.8:0,now(),.03)},get on(){return on},heat(h){heat=h},pause(p){if(A)p?A.suspend():A.resume()},
 play(k,v=1){if(!A||A.state!=='running'||!on)return;const f=S[k];if(f)f(v,now())}}
const env=(g,t,a,p,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,p),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)}
const nz=(t,d,p,type,f0,f1,q=.7,a=.002)=>{const s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);env(g,t,a,p,d);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random());s.stop(t+d+a+.05)}
const tone=(t,d,p,type,f0,f1,a=.003,to=out)=>{const o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+d);env(g,t,a,p,d);o.connect(g);g.connect(to);o.start(t);o.stop(t+d+a+.05)}
const S={
 pistol(v,t){nz(t,.16,.5*v,'lowpass',5200,500);tone(t,.1,.45*v,'sine',190,60)},
 enemy(v,t){nz(t,.12,.26*v,'bandpass',1900,600,1);tone(t,.07,.2*v,'triangle',260,90)},
 mini(v,t){nz(t,.07,.34*v,'lowpass',3400,700);tone(t,.05,.32*v,'square',120,55)},
 rifle(v,t){nz(t,.5,.6*v,'lowpass',7000,300);tone(t,.18,.5*v,'sine',240,45);nz(t+.12,.6,.14*v,'bandpass',900,300,1)},
 rocket(v,t){nz(t,.7,.45*v,'bandpass',500,2600,.8,.02);tone(t,.3,.3*v,'sine',90,50)},
 boom(v,t){nz(t,1.3,.9*v,'lowpass',2400,60);tone(t,.7,.9*v,'sine',95,26);nz(t,.12,.5*v,'highpass',1500,900)},
 big(v,t){nz(t,3.2,1*v,'lowpass',1900,40);tone(t,1.8,1*v,'sine',70,20);nz(t+.15,2.2,.5*v,'bandpass',320,90,.6,.1);nz(t,.2,.6*v,'highpass',1800,900)},
 fall(v,t){nz(t,4,.9*v,'lowpass',500,60,.7,.4);for(let i=0;i<9;i++)nz(t+.3+Math.random()*2.4,.4,.35*v,'lowpass',900,90);tone(t,3,.5*v,'sine',48,22,.3)},
 glass(v,t){for(let i=0;i<5;i++){tone(t+Math.random()*.16,.12+Math.random()*.15,.05*v,'sine',2600+Math.random()*3600)}nz(t,.25,.16*v,'highpass',4200,3000)},
 hit(v,t){nz(t,.09,.3*v,'lowpass',900,200);tone(t,.09,.3*v,'sine',140,50)},ping(v,t){tone(t,.16,.07*v,'triangle',1500+Math.random()*1500,700)},
 scream(v,t){tone(t,.45,.06*v,'sawtooth',620+Math.random()*420,380+Math.random()*200,.04)},
 red(v,t){tone(t,.35,.25,'sawtooth',160,1100,.01);tone(t+.05,.3,.18,'square',320,1700,.01)},gold(v,t){[523,659,784,1047].forEach((f,i)=>tone(t+i*.055,.7,.13,'sine',f,0,.01))},blue(v,t){tone(t,.9,.3,'sine',330,82,.01);tone(t,.9,.16,'sawtooth',165,41,.01);nz(t+.1,.5,.12,'bandpass',800,200,3)},
 crash(v,t){tone(t,.8,.18,'triangle',420,95,.02)},show(v,t){[660,880].forEach((f,i)=>tone(t+i*.1,.3,.12,'triangle',f))},tap(v,t){tone(t,.06,.1,'sine',620,480)},no(v,t){tone(t,.16,.13,'square',150,110)},
 clang(v,t){[180,267,411,590].forEach(f=>tone(t,.7,.17*v,'triangle',f,f*.97));nz(t,.3,.5*v,'lowpass',1600,200)},roll(v,t){nz(t,.13,.12*v,'bandpass',700,500,2)},tyres(v,t){nz(t,1,.3*v,'bandpass',2100,1300,9,.05)},door(v,t){nz(t,.10,.4*v,'lowpass',900,200);tone(t,.08,.3*v,'sine',110,60)},siren(v,t){for(let i=0;i<4;i++){tone(t+i*.55,.5,.07*v,'triangle',620,930,.04);tone(t+i*.55+.27,.3,.06*v,'triangle',930,620,.02)}},engine(v,t){tone(t,1.4,.2*v,'sawtooth',52,120,.1)}}
// the tune: E minor over four bars, stand-up bass and vibes, swung; brushes and hats join when it gets hot
const BASS=[40,43,45,47, 45,48,52,48, 42,45,48,45, 47,46,45,42],CH=[[55,59,62,66],[57,60,64,67],[54,57,60,64],[51,57,60,66]],MEL=[71,0,74,0,0,78,76,0, 0,72,0,76,79,0,0,0, 78,0,0,76,0,72,0,69, 0,0,71,0,69,0,66,0],hz=m=>440*2**((m-69)/12)
function tick(){if(!A||A.state!=='running')return;const B=60/(heat>.4?138:112)/2;while(next<now()+.18){const s=step%32,sw=s%2?B*.3:0,t=next+sw,bar=s>>3
  if(s%2===0)tone(t,.36,.5,'triangle',hz(BASS[s>>1]),0,.008,mus),tone(t,.2,.25,'sine',hz(BASS[s>>1]+12),0,.004,mus)
  if(s%8===3||s%8===6)for(const n of CH[bar])tone(t,.9,.055,'sine',hz(n),0,.006,mus),tone(t,.4,.02,'sine',hz(n)*4,0,.003,mus)
  if(MEL[s]&&(Math.floor(step/32)%2||heat>.4))tone(t,1.1,.11,'sine',hz(MEL[s]),0,.005,mus),tone(t,.25,.05,'sine',hz(MEL[s])*4,0,.002,mus)
  const h=(d,p,f)=>{const x=A.createBufferSource(),q=A.createBiquadFilter(),g=A.createGain();x.buffer=noise;q.type='highpass';q.frequency.value=f;env(g,t,.002,p,d);x.connect(q);q.connect(g);g.connect(mus);x.start(t,Math.random());x.stop(t+d+.05)}
  if(s%4===2)h(.08,.10,6500);else if(s%2===1)h(.03,.05,8000);if(heat>.4){if(s%8===4)h(.16,.3,1700);if(s%4===0)tone(t,.16,.7,'sine',120,42,.002,mus)}
  next+=B;step++}if(next<now()-.5)next=now()+.05}
