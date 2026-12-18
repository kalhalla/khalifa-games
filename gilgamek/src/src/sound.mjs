// Small synthesised sound set. Nothing plays until the first tap or key press unlocks audio.
export function createSound(){
 let ctx=null,master=null,noise=null,muted=false,wind=null
 function unlock(){
  if(ctx){ctx.resume&&ctx.resume();return}
  try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
  master=ctx.createGain();master.gain.value=muted?0:.8;master.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const ch=noise.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1
  const src=ctx.createBufferSource();src.buffer=noise;src.loop=true
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=320;f.Q.value=.6
  const g=ctx.createGain();g.gain.value=.05;src.connect(f);f.connect(g);g.connect(master);src.start()
  const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.11;lg.gain.value=170;lfo.connect(lg);lg.connect(f.frequency);lfo.start();wind=g
 }
 function tone(type,f0,f1,dur,vol,delay=0){
  if(!ctx)return;const a=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(f0,a);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),a+dur)
  g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(vol,a+.006);g.gain.exponentialRampToValueAtTime(.0001,a+dur)
  o.connect(g);g.connect(master);o.start(a);o.stop(a+dur+.02)
 }
 function burst(f0,f1,dur,vol,delay=0,type='lowpass'){
  if(!ctx)return;const a=ctx.currentTime+delay,s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=noise;s.loop=true;fl.type=type;fl.frequency.setValueAtTime(f0,a);fl.frequency.exponentialRampToValueAtTime(Math.max(30,f1),a+dur)
  g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(vol,a+.004);g.gain.exponentialRampToValueAtTime(.0001,a+dur)
  s.connect(fl);fl.connect(g);g.connect(master);s.start(a,Math.random());s.stop(a+dur+.02)
 }
 const S={
  fire(k=1){tone('triangle',150/k,36,.3,.32*Math.min(1.4,k));burst(5700,212,.5,.3*Math.min(1.4,k))},
  hit(){tone('square',420,90,.12,.1);burst(2600,300,.22,.24)},
  boom(k=1){tone('sine',90,28,.9,.5*k);burst(1800,90,1.1,.5*k);burst(900,60,1.5,.25*k,.12)},
  wall(){burst(1400,200,.18,.1)},
  crate(){tone('square',220,70,.1,.08);burst(3000,400,.16,.18)},
  step(k=1){tone('sine',70/k,34,.12,.05*k*k);burst(500,90,.1,.035*k*k)},
  dash(){burst(400,3600,.24,.14,0,'bandpass')},
  pack(){tone('sine',660,660,.12,.12);tone('sine',990,990,.2,.12,.09);tone('sine',1320,1320,.3,.1,.18)},
  revive(){tone('triangle',330,660,.35,.16);tone('sine',880,880,.4,.1,.2)},
  mark(){tone('sawtooth',880,620,.16,.05);tone('sawtooth',880,620,.16,.05,.22)},
  whistle(){tone('sine',1900,500,.5,.05)},
  go(){tone('square',523,523,.1,.09);tone('square',784,784,.28,.09,.1)},
  tick(){tone('square',392,392,.07,.06)},
  win(){[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.32,.13,i*.13))},
  lose(){[392,330,262,196].forEach((f,i)=>tone('triangle',f,f*.97,.4,.13,i*.17))},
  ui(){tone('square',700,700,.04,.05)}
 }
 return {unlock,play(n,...a){if(ctx&&!muted&&S[n])S[n](...a)},
  get muted(){return muted},toggle(){muted=!muted;if(master)master.gain.value=muted?0:.8;return muted}}
}
