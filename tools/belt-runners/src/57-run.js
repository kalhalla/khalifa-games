/* ---------- the run ----------
   One asteroid after another, each worth more and nastier than the last. The diamond has a price that drops with every knock.
   After each delivery the crew chooses: bank the lot, or risk it all on one more. Lose a diamond and the hold goes with it.
   A rock is a pure function of (seed, n), so friends only need those two numbers. */
var RUN={on:false,seed:0,n:0,hold:0,val:0,val0:0,vote:[0,0,0],view:'',timer:null,best:0,got:0,lost:0,cr:0,rec:false};
function gbp(v){return '\u00A3'+Math.round(v).toString().replace(/\B(?=(\d{3})+$)/g,',');}
var RTPL=[
  {n:'Easy pickings',w:'A gold seam round the back pays a quarter extra',v:6000,r:1.0,m:6,sd:18,seams:2,gold:2.5,work:2.8},
  {n:'Glass diamond',w:'Knocks cost double. There is a geyser on the way home',v:9500,r:1.4,m:8,sd:21,seams:2,work:3.2,glass:1,haz:[{k:'vent',x:5.6,z:-9.5,d:-0.42,len:15,T:8,on:3,warn:2.2,off:1}]},
  {n:'Two for one',w:'Time for only one. The big one is worth nearly double',v:7500,r:1.1,m:6,sd:23,seams:2,work:3.2,limit:80,alt:{a:1.95,r:2.0,m:12,seams:4,pay:1.9},haz:[{k:'mag',x:8.6,z:-11.5,R:8.5,T:9,on:3.2,warn:2}]},
  {n:'The boom',w:'Through the swinging boom, or round through the mines',v:9500,r:1.8,m:8,sd:31,seams:3,work:3,round:1,limit:150,haz:[{k:'arm',x:0,z:-18,len:5.2,w:0.5,a0:1.2,n:2,say:'Time it, or go round'}],mines:[[8.5,-11.5],[9.5,-18],[8,-24.5],[-8.5,-11.5],[-9.5,-18],[-8,-24.5]]},
  {n:'Claim jumpers',w:'Other miners want it. Drill the seams in order, or shoot them open',v:10000,r:2.1,m:9,sd:26,seams:4,work:2.7,seq:1,blast:1,limit:150,foes:[{k:1,t:2.5,every:9,max:2,free:1}]},
  {n:'Crosswinds',w:'Two geysers, blowing opposite ways',v:8500,r:1.6,m:9,sd:26,seams:3,work:3,haz:[{k:'vent',x:6.4,z:-11.5,d:-0.95,len:14,T:10,on:2.8},{k:'vent',x:-6.4,z:-15.5,d:0.95,len:14,T:10,on:2.8,off:5}]},
  {n:'Sunburn',w:'When the star flares, hide in the blue shade',v:9000,r:1.7,m:9,sd:25,seams:3,work:3,haz:[{k:'flare',a:[1.57,-1.57],T:26,on:2.2,warn:4}]},
  {n:'Slingshot',w:'Magnets: pink pulls, blue pushes',v:9000,r:1.6,m:10,sd:27,seams:3,work:3,haz:[{k:'mag',x:6.4,z:-12.5,R:8,T:7,on:2.6,flip:1,say:'Pink pulls, blue pushes'},{k:'mag',x:-6.6,z:-18,R:8,T:7,on:2.6,flip:1,off:3.5}]}
];
var RTWIST=[
  {n:'Rock storm',f:function(L){L.inc*=0.6;L.shower[2]+=2;}},
  {n:'Leech nest',f:function(L){L.foes.push({k:0,t:5,every:7,max:3});}},
  {n:'Claim jumpers',f:function(L){L.foes.push({k:1,t:3,every:9,max:2,free:1});}},
  {n:'Minefield',f:function(L,R){for(var i=0;i<5;i++)L.mines.push([(i%2?1:-1)*(5+R()*6),-10.5-R()*(L.sd-15)]);}}
];
function runRock(seed,n){
  var R=mulberry32(seed),o=[1,2,3,4,5,6,7],i,j,q,L,T,lap=n>0?Math.floor((n-1)/7):0;
  for(i=6;i>0;i--){j=Math.floor(R()*(i+1));q=o[i];o[i]=o[j];o[j]=q;}
  /* the two hardest never come straight after the first rock */
  if(o[0]===3||o[0]===4){j=o[1]!==3&&o[1]!==4?1:2;q=o[0];o[0]=o[j];o[j]=q;}
  T=RTPL[n?o[(n-1)%7]:0];R=mulberry32(seed+n*7919+1);
  L=JSON.parse(JSON.stringify(T));
  L.jobs=1;L.run=1;L.hp=1;L.hard=0.9;L.distract=0;L.par=60;L.sec=Math.floor(n/2)%3;L.tier=Math.min(4,1+Math.floor(n/2));L.limit=L.limit||115;
  L.m=Math.min(13,L.m+n*0.35);L.inc=Math.max(3.6,8.5-0.55*n);L.shower=[Math.max(8,19-1.5*n),Math.max(13,25-1.5*n),Math.min(9,3+Math.floor(n/2))];
  L.acc=n>1?Math.min(0.15,0.05+0.02*n):0;L.foes=L.foes||[];L.mines=L.mines||[];
  L.foes.push({k:0,t:14-Math.min(8,n),every:Math.max(8,15-n),max:n>4?2:1});
  L.val=L.v*(1+0.5*n);L.tag=L.n;L.hint=L.w+'.';
  if(n>1&&(lap>0||R()<0.5)){var tw=RTWIST[Math.floor(R()*4)%4];if(tw.n!==L.n){tw.f(L,R);L.val*=1.25;L.twist=tw.n;}}
  L.val=Math.round(L.val/100)*100;
  if(L.alt)L.alt.val=Math.round(L.val*L.alt.pay/100)*100;
  return L;
}
function startRun(){if(NET.role==='client')return;DAILY.on=false;lv=0;RUN.on=true;RUN.seed=1+Math.floor(Math.random()*9e7);RUN.n=0;RUN.hold=0;runTrack('start',NET.role);reset();}
function runTrack(a,b){try{if(window.kgEvent)window.kgEvent('run-'+a,b);}catch(_){}}
/* every device, at the start of each rock */
function runBegin(){clearTimeout(RUN.timer);RUN.vote=[0,0,0];RUN.view='';RUN.val=RUN.val0=RUN.on?LV.val:0;RUN.shown=0;document.body.classList.toggle('run',RUN.on);if(RUN.on&&RUN.n===0&&!SAVE.tut&&NET.role!=='client')LV.limit=0;}
/* a knock takes money off. Blows with a name cost a fixed share; plain bumps cost by how hard they were. */
function runHurt(txt,dv){
  if(t-JB.hurtT<0.5||state!=='play'||D.lock||D.cap||D.falling)return;
  JB.hurtT=t;var f=txt?0.16:Math.max(0.04,Math.min(0.25,0.04+0.06*(dv-LV.hard)));if(LV.glass)f*=2;
  var c=Math.max(100,Math.round(RUN.val0*f/100)*100);RUN.val=Math.max(0,RUN.val-c);doFx(9,D.pos.x,1.2,D.pos.z);
  if(RUN.val<RUN.val0*0.1){RUN.val=0;finish(false,'The diamond smashed to pieces.');return;}
  sayAll('-'+gbp(c)+'! '+(txt||'Mind the diamond!'),0.5);
}
/* ---- the end of a rock, on every device ---- */
function runSettle(win,msg){
  hush();cgPlay(false);PAUSED=false;SAVE.tut=1;clearTimeout(RUN.timer);RUN.vote=[0,0,0];
  state=win?'won':'lost';sndScene(win?'won':'lost',LV.sec||0);
  if(win){
    RUN.got=RUN.val+(JB.gold?Math.round(RUN.val0*0.25/100)*100:0);RUN.hold+=RUN.got;celebrate();sfx('win');persist();runView('pick');
  }else{
    RUN.cr=8+Math.round(RUN.hold/2500);RUN.lost=RUN.hold+RUN.val0;RUN.hold=0;SAVE.cr+=RUN.cr;sfx('lose');clipMark(2,'IT WAS WORTH '+gbp(RUN.val0));runTrack('bust',(RUN.n+1)+'-'+Math.round(RUN.lost/1000)+'k-'+NET.role);persist();
    RUN.msg=/time ran out/i.test(msg)?'You ran out of time':/smashed/.test(msg)?'The diamond smashed to pieces':'The diamond drifted into deep space';runView('bust');
  }
}
function runBank(){
  if(!RUN.on||RUN.view==='bank')return;
  RUN.cr=Math.max(10,Math.round(RUN.hold/200));SAVE.cr+=RUN.cr;var b=SAVE.run||{v:0,n:0};RUN.rec=RUN.hold>b.v;SAVE.run={v:Math.max(b.v,RUN.hold),n:Math.max(b.n,RUN.n+1)};persist();
  sfx('win');runTrack('bank',(RUN.n+1)+'-'+Math.round(RUN.hold/1000)+'k-'+NET.role);runView('bank');
}
/* ---- bank or risk: everyone votes. If the crew cannot agree, the ship tosses a coin. 1 = one more, 2 = bank ---- */
function runVote(v){
  if(RUN.view!=='pick'||RUN.vote[NET.me])return;
  if(NET.role==='client'){RUN.vote[NET.me]=v;send({t:'rv',v:v});runVotes();}else runVoted(0,v);
}
function runVoted(i,v){
  if(RUN.view!=='pick'||RUN.vote[i])return;RUN.vote[i]=v===1?1:2;
  if(NET.role==='host')send({t:'rt',v:RUN.vote});runVotes();runCount();
}
function runPeople(){var o=[0];for(var i=1;i<players.length;i++)if(players[i].remote)o.push(i);return o;}
function runCount(){
  if(NET.role==='client'||RUN.view!=='pick'||RUN.vote[0]===3)return;
  var q=runPeople(),a=0,b=0;q.forEach(function(i){if(RUN.vote[i]===1)a++;else if(RUN.vote[i]===2)b++;});
  clearTimeout(RUN.timer);if(a+b===0)return;
  if(a+b<q.length){/* someone has wandered off: fifteen seconds, then the votes cast decide */RUN.timer=setTimeout(function(){runDecide(a,b);},15000);return;}
  runDecide(a,b);
}
function runDecide(a,b){
  var tie=a===b,r=tie?(Math.random()<0.5?1:2):(a>b?1:2);RUN.vote[0]=3;
  if(NET.role==='host')send({t:'rd',r:r,c:tie?1:0});
  runDecided(r,tie);
}
function runDecided(r,tie){
  clearTimeout(RUN.timer);RUN.view='wait';$('runBank').disabled=$('runMore').disabled=true;
  $('runVotes').innerHTML=tie?'<b>You disagree. Tossing a coin\u2026</b>':'';if(tie)sfx('warn');
  RUN.timer=setTimeout(function(){
    if(tie)$('runVotes').innerHTML='<b>'+(r===1?'Tails: one more!':'Heads: bank it!')+'</b>';
    RUN.timer=setTimeout(function(){if(!RUN.on)return;if(r===2)runBank();else if(NET.role!=='client'){runTrack('more',(RUN.n+2)+'-'+NET.role);RUN.n++;reset();}},tie?900:0);
  },tie?1300:250);
}
/* ---- the screen between rocks ---- */
function runVotes(){
  var h='';if(NET.role!=='solo'&&RUN.view==='pick')h=(NET.role==='host'?runPeople():[0,NET.me]).map(function(i){var v=RUN.vote[i];return '<i style="--c:'+CHEX[i]+'">'+(i===NET.me?'You':cleanName(players[i].nm)||'Friend')+': '+(v===1?'one more':v===2?'bank it':'thinking\u2026')+'</i>';}).join('');
  $('runVotes').innerHTML=h;$('runBank').classList.toggle('on',RUN.vote[NET.me]===2);$('runMore').classList.toggle('on',RUN.vote[NET.me]===1);
}
function runView(v){
  RUN.view=v;var pick=v==='pick',L,cl=NET.role==='client',b=SAVE.run||{v:0};uiStop();toastT=0;$('toast').classList.remove('on');
  $('runT').textContent=pick?'+'+gbp(RUN.got):v==='bank'?'Banked!':'You lost the lot';
  $('runS').textContent=pick?(RUN.val<RUN.val0?gbp(RUN.val0-RUN.val)+' knocked off it on the way in'+(JB.gold?', plus gold':''):'Not a scratch on it'+(JB.gold?', plus gold':'')):v==='bank'?(RUN.n+1)+(RUN.n?' asteroids':' asteroid')+' in one run. '+(RUN.rec?'Your best yet!':'Your best is '+gbp(b.v)+'.'):RUN.msg+' on asteroid '+(RUN.n+1)+'.';
  $('runBigL').textContent=pick?'In the hold':v==='bank'?'Safe in the bank':'Gone';$('runBig').textContent=gbp(v==='bust'?RUN.lost:RUN.hold);$('runBig').className=v;
  $('runNext').hidden=!pick;$('runPick').hidden=!pick;$('runEnd').hidden=pick;$('runVotes').hidden=!pick;
  if(pick){L=runRock(RUN.seed,RUN.n+1);
    $('runNext').innerHTML='<small>Next: asteroid '+(RUN.n+2)+'</small><b>'+uiEsc(L.n)+'<em>'+(L.alt?gbp(L.val)+' or '+gbp(L.alt.val):gbp(L.val))+'</em></b><p>'+uiEsc(L.w)+'.'+(L.twist?' <strong>Also: '+L.twist.toLowerCase()+'.</strong>':'')+'</p>';
    $('runBank').disabled=$('runMore').disabled=false;$('runBank').innerHTML='Bank it<small>Keep '+gbp(RUN.hold)+'</small>';$('runMore').innerHTML='<span>One more<small>Or lose it all</small></span>'+uiIcon('play');
  }else{
    var g=$('runGo');g.disabled=cl;g.innerHTML='<span>'+(cl?'Waiting for the host':'New run')+'<small>+'+RUN.cr+' credits for the workshop</small></span>'+(cl?'':uiIcon('play'));
    $('runHome').textContent=cl?'Leave crew':NET.role==='host'?'Crew room':'Home';
  }
  runVotes();clipShow();uiShow('vRun');$('vRun').classList.add('fresh');setTimeout(function(){$('vRun').classList.remove('fresh');},700);
}
function runInit(){
  $('runBank').onclick=function(){runVote(2);};$('runMore').onclick=function(){runVote(1);};
  $('runGo').onclick=startRun;$('runShop').onclick=function(){uiShop();};
  $('runHome').onclick=function(){if(NET.role==='client')uiLeaveCrew();goHome();};$('runShare').onclick=clipShare;
}
/* once a frame: the price on the screen */
function runSync(){
  if(!RUN.on||state!=='play')return;
  setTxt('gemHp',gbp(D.lock&&LV.alt&&sitePct(1)>sitePct(0)?LV.alt.val:RUN.val));setTxt('aboard',RUN.hold?gbp(RUN.hold)+' in the hold':'');
  if(RUN.shown&&RUN.val<RUN.shown){var e=$('gemHp');e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit');}
  RUN.shown=RUN.val;
}

/* ---------- ghosts ----------
   Lost in space, but not out of it: a person haunts the level for nine seconds and can BOO rocks, leeches and rivals away. */
var GHOSTT=9,GH=[];
(function(){for(var i=0;i<3;i++){var m=new THREE.MeshBasicMaterial({color:[0xffc9a8,0xa8e8ff,0xc4ffd0][i],transparent:true,opacity:0.5,depthWrite:false,toneMapped:false,fog:false}),k=new THREE.MeshBasicMaterial({color:0x05060d,toneMapped:false,fog:false}),g=new THREE.Group(),
  a=new THREE.Mesh(new THREE.SphereGeometry(0.75,16,12,0,6.2832,0,1.6),m),b=new THREE.Mesh(new THREE.CylinderGeometry(0.75,0.95,1.1,16,1,true),m);a.position.y=1.7;b.position.y=1.15;g.add(a);g.add(b);
  [-0.26,0.26].forEach(function(x){var e=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,6),k);e.position.set(x,1.85,0.66);g.add(e);});g.visible=false;W.add(g);GH.push(g);}})();
function ghostStart(p,person){
  p.respawn=person?GHOSTT:4;p.ghost=person?1:0;p.gcd=0.5;
  if(person){var r=Math.hypot(p.pos.x,p.pos.z)||1;p.pos=V(p.pos.x/r*17,p.pos.z/r*17);p.vel=V(0,0);tellP(p,'You\'re a ghost! BOO at rocks to save your crew',0.4,0);}
}
function ghostStep(p,dt){
  var i=p===ME()?readInput():p.remote&&performance.now()-p.netIn.at<600?p.netIn:V(0,0),k=Math.min(1,5*dt),r;
  if(p.gcd>0)p.gcd-=dt;p.input.x=i.x;p.input.z=i.z;p.vel.x+=(i.x*11-p.vel.x)*k;p.vel.z+=(i.z*11-p.vel.z)*k;p.pos.x+=p.vel.x*dt;p.pos.z+=p.vel.z*dt;
  r=Math.hypot(p.pos.x,p.pos.z);if(r>34){p.pos.x*=34/r;p.pos.z*=34/r;}
}
function boo(p){
  if(p.gcd>0)return;p.gcd=1.2;doFx(10,p.pos.x,1.4,p.pos.z);var i,e,dx,dz,d;
  for(i=0;i<inc.length;i++){e=inc[i];if(!e.on)continue;dx=e.x-p.pos.x;dz=e.z-p.pos.z;d=Math.hypot(dx,dz)||1;if(d<9&&Math.abs(e.y)<16){e.vx+=dx/d*11;e.vz+=dz/d*11;}}
  for(i=0;i<EN.length;i++){e=EN[i];if(!e.on||e.k===2)continue;dx=e.x-p.pos.x;dz=e.z-p.pos.z;d=Math.hypot(dx,dz)||1;if(d<8){if(e.st===1&&e.k===0&&players[e.ti])say(players[e.ti],'The ghost scared it off!');e.st=0;e.ti=-1;e.wait=2;e.vx=dx/d*15;e.vz=dz/d*15;}}
  if(!D.lock&&!D.cap&&!D.falling){dx=D.pos.x-p.pos.x;dz=D.pos.z-p.pos.z;d=Math.hypot(dx,dz)||1;if(d<D.r+5){D.vel.x+=dx/d*0.9;D.vel.z+=dz/d*0.9;}}
}
function ghostSync(){for(var i=0;i<3;i++){var p=players[i],g=GH[i];g.visible=state==='play'&&!!p.ghost&&p.respawn>0;if(g.visible){g.position.set(p.pos.x,0.35*Math.sin(camClock*3+i),p.pos.z);if(Math.hypot(p.vel.x,p.vel.z)>0.6)g.rotation.y=Math.atan2(p.vel.x,p.vel.z);}}}

/* ---------- the clip ----------
   While a run is on, a small copy of the picture is recorded in two overlapping loops, so that one of them always holds the last
   several seconds. When somebody is launched, that loop is kept, and the menus offer it to share. Nothing leaves the device until then. */
var CLIP={cv:null,cx:null,st:null,rec:[],type:'',due:0,pri:0,cap:'',capT:0,blob:null,url:'',last:0,dead:false,has:0};
function clipType(){var a=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'],i;for(i=0;i<a.length;i++)try{if(MediaRecorder.isTypeSupported(a[i]))return a[i];}catch(_){}return '';}
function clipNew(){
  var o={c:[],t0:performance.now(),keep:false,r:null};
  o.r=new MediaRecorder(CLIP.st,{mimeType:CLIP.type,videoBitsPerSecond:1800000});
  o.r.ondataavailable=function(e){if(e.data&&e.data.size)o.c.push(e.data);};
  o.r.onstop=function(){if(!o.keep||!o.c.length)return;if(CLIP.url)URL.revokeObjectURL(CLIP.url);CLIP.blob=new Blob(o.c,{type:CLIP.type.split(';')[0]});CLIP.url=URL.createObjectURL(CLIP.blob);CLIP.has=o.pri;clipShow();};
  o.r.start();return o;
}
function clipStart(){
  try{
    if(!window.MediaRecorder||!renderer.domElement.captureStream&&!HTMLCanvasElement.prototype.captureStream){CLIP.dead=true;return;}
    CLIP.type=clipType();if(!CLIP.type){CLIP.dead=true;return;}
    var c=CLIP.cv=document.createElement('canvas'),up=window.innerHeight>window.innerWidth;c.width=up?360:640;c.height=up?640:360;CLIP.cx=c.getContext('2d');CLIP.cx.fillRect(0,0,c.width,c.height);CLIP.st=c.captureStream(24);
    if(SND.ctx&&SND.ctx.state==='running'&&SND.master)try{var d=SND.ctx.createMediaStreamDestination();SND.master.connect(d);CLIP.aud=d;d.stream.getAudioTracks().forEach(function(a){CLIP.st.addTrack(a);});}catch(_){}
    CLIP.rec=[clipNew(),null];
  }catch(_){CLIP.dead=true;clipStop();}
}
function clipStop(){
  CLIP.rec.forEach(function(o){if(o)try{if(o.r.state!=='inactive')o.r.stop();}catch(_){}});CLIP.rec=[];
  try{if(CLIP.aud)SND.master.disconnect(CLIP.aud);}catch(_){}try{if(CLIP.st)CLIP.st.getTracks().forEach(function(k){k.stop();});}catch(_){}CLIP.aud=CLIP.st=CLIP.cv=null;CLIP.due=0;
}
/* p: how good a moment it is. A better or newer one replaces the last. */
function clipMark(p,cap){if(!CLIP.cv||p<CLIP.has||(CLIP.due&&p<CLIP.pri))return;CLIP.pri=p;CLIP.cap=cap;CLIP.capT=performance.now();if(!CLIP.due)CLIP.due=performance.now()+3300;}
function clipFrame(now){
  var on=RUN.on&&(state==='play'||CLIP.due>0)&&!PAUSED;
  /* a phone that is struggling needs its strength for the game */
  if(GOV.lvl>=3&&GOV.ms>38){if(CLIP.cv)clipStop();return;}
  if(!on){if(CLIP.cv&&!CLIP.due&&state!=='play')clipStop();return;}
  if(CLIP.dead)return;if(!CLIP.cv){if(state!=='play')return;clipStart();if(!CLIP.cv)return;}
  if(now-CLIP.last<40)return;CLIP.last=now;
  try{
    var s=renderer.domElement,c=CLIP.cv,x=CLIP.cx,k=Math.max(c.width/s.width,c.height/s.height),w=s.width*k,h=s.height*k;
    x.drawImage(s,(c.width-w)/2,(c.height-h)/2,w,h);
    x.textAlign='center';x.lineJoin='round';x.strokeStyle='#05060d';
    var tx=function(q,y,z,f){x.font='800 '+z+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';x.lineWidth=z/5;x.strokeText(q,c.width/2,y,c.width-24);x.fillStyle=f;x.fillText(q,c.width/2,y,c.width-24);};
    tx(gbp(RUN.val),46,34,'#ffd23a');if(CLIP.cap&&performance.now()-CLIP.capT<3500)tx(CLIP.cap,c.height*0.24,38,'#ffffff');
    tx(CG.on?'HEAVY CARAT':'khalifa.games/heavy-carat',c.height-18,20,'#ffffff');
    var n=performance.now(),A=CLIP.rec,i,o;
    if(CLIP.due&&n>CLIP.due){
      o=!A[1]||A[0]&&A[0].t0<A[1].t0?0:1;A[o].keep=true;A[o].pri=CLIP.pri;A[o].r.stop();A[o]=null;CLIP.due=0;CLIP.cap='';if(state==='play')A[o]=clipNew();else clipStop();return;
    }
    for(i=0;i<2;i++){o=A[1-i];if(!A[i]){if(o&&n-o.t0>4800)A[i]=clipNew();}else if(!CLIP.due&&n-A[i].t0>9600&&o&&n-o.t0>4500){A[i].r.stop();A[i]=clipNew();}}
  }catch(_){CLIP.dead=true;clipStop();}
}
function clipShow(){
  var b=$('runClip'),v=$('runVid');b.hidden=!CLIP.url||CG.on;if(b.hidden)return;
  if(v.dataset.u!==CLIP.url){v.dataset.u=CLIP.url;v.src=CLIP.url;}try{var q=v.play();if(q&&q.catch)q.catch(function(){});}catch(_){}
}
function clipForget(){CLIP.has=0;CLIP.blob=null;if(CLIP.url)URL.revokeObjectURL(CLIP.url);CLIP.url='';$('runVid').removeAttribute('src');$('runVid').dataset.u='';}
function clipShare(){
  if(!CLIP.blob)return;var mp4=/mp4/.test(CLIP.type),f,link=SITE+'?src=clip',tx='Hauling a giant diamond went badly. Your turn: '+link;runTrack('clip',NET.role);
  try{f=new File([CLIP.blob],'heavy-carat.'+(mp4?'mp4':'webm'),{type:CLIP.blob.type});if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],text:tx}).catch(function(e){if(!e||e.name!=='AbortError')clipSave(mp4,link);});return;}}catch(_){}
  clipSave(mp4,link);
}
function clipSave(mp4,link){var a=document.createElement('a');a.href=CLIP.url;a.download='heavy-carat.'+(mp4?'mp4':'webm');document.body.appendChild(a);a.click();a.remove();copyLink(link);}
