/* ---------- stand-ins for an empty seat ----------
   They use the same commands a person does. The Commander bot talks, because the Driver cannot see what is coming. */
var Bots=(function(O){
  var K=O.K,hyp=O.hyp;
function roadPads(r){return r==='L'?[4,5,2,3,1]:[9,10,7,8,6];}
function threat(G){var n={L:0,R:0},l=(G.q&&G.phase==='wave'?G.q.filter(function(s){return s[0]<G.qt+14;}):O.waveList(G.phase==='pick'?G.wave+1:G.wave).slice(0,6));
  l.forEach(function(s){if(s[1]==='w')n[s[2]]++;});G.E.forEach(function(e){if(e.ty==='w')n[e.rd]+=1.2;});return n;}
function guns(G,r){return G.O.filter(function(o){return o.st==='set'&&(r==='L'?o.pad<6:o.pad>5);}).length;}
function commander(G,m,dt){
  m.t=(m.t||0)-dt;m.s=(m.s||0)-dt;
  if(G.run&&m.path){m.pi=(m.pi||0)+dt*15;var q=m.path,i=Math.min(q.length-1,Math.floor(m.pi/4));O.cmd(G,'C',{k:'steer',x:q[i][0],z:q[i][1]});}
  if(m.t>0)return;m.t=.7;
  var d=G.drv,n=threat(G),c=function(o){O.cmd(G,'C',o);};
  if(m.ph!==G.phase+G.wave){m.ph=G.phase+G.wave;
    var w=G.phase==='pick'?G.wave+1:G.wave;
    if(!G.tut&&(G.phase==='pick'||G.phase==='ready'))O.say(G,'C',w===1?'RAIDERS COMING DOWN THE LEFT!':w===2?'NEXT: BOTH ROADS! RIGHT FIRST!':'NEXT: FLYERS! THEY STEAL CRATES!');}
  if(G.phase==='pick'&&!G.picked&&G.pt<9)c({k:'pick',v:G.wave===1?'cash':G.wall<70?'repair':'cash'});
  var need=n.L/(1+guns(G,'L')*1.6)>=n.R/(1+guns(G,'R')*1.6)?'L':'R';
  var loose=G.O.some(function(o){return o.k==='c'&&(o.st==='ground'||o.st==='air'||o.st==='drv');});
  var set=G.O.filter(function(o){return o.st==='set';}),ty=set.length>=2&&!set.some(function(o){return o.ty==='m';})&&G.cash>=90&&O.level(G)>2?'m':'g';
  if(!loose&&set.length<7&&G.cash>=K.COST[ty]){c({k:'buy',ty:ty,x:need==='L'?-6.5:6.5,z:15});m.pd=1;}
  if(loose&&!G.pad){var p=roadPads(need).concat(roadPads(need==='L'?'R':'L')).filter(function(i){return !O.padUsed(G,i);})[0];if(p)c({k:'mark',pad:p});}
  /* one side empty and the other doubled up: ask for a gun to be moved */
  if(!loose&&!G.mark&&m.s<=0&&G.cash<60){var o2=need==='L'?'R':'L';if(n[need]>2&&guns(G,need)===0&&guns(G,o2)>0&&n[o2]<2){var g=set.filter(function(o){return need==='L'?o.pad>5:o.pad<6;})[0];if(g){c({k:'mark',id:g.id});m.s=14;}}}
  if(!loose&&!G.mark&&m.s<=0&&G.phase!=='wave'){var wr=G.O.filter(function(o){return o.k==='w'&&o.st==='ground';});if(wr.length&&!d.tow.length){c({k:'mark',id:wr[0].id});m.s=6;}}
  if(G.strikes>0&&!G.run&&O.level(G)>1)['L','R'].forEach(function(r){if(G.run)return;var L=G.E.filter(function(e){return e.ty==='w'&&e.rd===r;}).sort(function(a,b){return b.z-a.z;});
    if(L.length>=4&&L[0].z-L[3].z<12&&hyp(d.x-L[1].x,d.z-L[1].z)>6){m.pi=0;m.path=[[L[0].x,L[0].z+1.4]];for(var k=1;k<5;k++)m.path.push([L[0].x,L[0].z+1.4-k*4]);c({k:'strike',x:L[0].x,z:L[0].z+1.4});}});
  if(G.gcd<=0&&G.E.length){var best=null,bs=-1e9;G.E.forEach(function(e){if(e.z<-41)return;var s=e.z+(e.ty==='f'?(e.m==='carry'?60:e.m==='latch'?40:-30):0);if(s>bs){bs=s;best=e;}});
    if(best){var x=best.x+best.vx*.9,z=best.z+best.vz*.9;if(hyp(d.x-x,d.z-z)>3.4||d.st==='hang'||G.rnd()<.06)c({k:'fire',x:x+(G.rnd()-.5)*.9,z:z+(G.rnd()-.5)*.9});}}
}
function driver(G,m,dt){
  var d=G.drv,g=null,want='',i,o,l,near=1.6;m.a=(m.a||0)-dt;m.w=(m.w||0)-dt;
  function press(){if(m.a<=0){m.a=.45;O.cmd(G,'D',{k:'act'});}}
  if(d.st==='hang'){m.h=(m.h||0)+dt;if(m.h>1.3){m.h=0;press();}return;}
  if(d.st!=='ok'){O.cmd(G,'D',{k:'in',x:0,z:0});return;}
  var foe=null,fd=1e9;G.E.forEach(function(e){if(e.ty==='f'&&e.m!=='go'){l=hyp(e.x-d.x,e.z-d.z);if(l<fd){fd=l;foe=e;}}});
  if(!foe)G.E.forEach(function(e){if(e.ty==='w'&&e.z>4){l=hyp(e.x-d.x,e.z-d.z);if(l<fd){fd=l;foe=e;}}});
  var crate=null,cd=1e9,wr=null,wd=1e9;G.O.forEach(function(q){l=hyp(q.x-d.x,q.z-d.z);if(q.k==='c'&&q.st==='ground'&&l<cd){cd=l;crate=q;}
    if(q.k==='w'&&q.st==='ground'){if(G.E.some(function(e){return e.ty==='w'&&hyp(e.x-q.x,e.z-q.z)<2.5;}))return;if(l<wd){wd=l;wr=q;}}});
  var mk=G.mark?O.byId(G.O,G.mark.id):null;if(mk&&mk.st!=='ground'&&mk.st!=='set')mk=null;
  if(d.car){var p=G.pad&&!O.padUsed(G,G.pad)?G.pad:0;if(!p){m.w2=(m.w2||0)+dt;if(m.w2>2.5){var b=1e9;for(i=1;i<O.PADS.length;i++){l=hyp(O.PADS[i][0]-d.x,O.PADS[i][1]-d.z);if(!O.padUsed(G,i)&&l<b){b=l;p=i;}}}else if(m.w2-dt<=.1)O.say(G,'D','WHICH PAD?');}
    else m.w2=0;
    if(p){g=O.PADS[p];if(hyp(g[0]-d.x,g[1]-d.z)<1.7)press();}else g=[0,8];}
  else if(mk&&mk.k==='c'){g=[mk.x,mk.z];if(hyp(g[0]-d.x,g[1]-d.z)<1.6)press();}
  else if(foe&&foe.ty==='f'){g=[foe.x,foe.z];if(fd<3)press();}
  else if(crate){g=[crate.x,crate.z];if(cd<1.6)press();}
  else if(d.tow.length>=3||(d.tow.length&&(!wr||wd>14)))g=[K.SX,K.SZ];
  else if(foe){g=[foe.x,foe.z];near=1.4;if(fd<3)press();}
  else if(mk)g=[mk.x,mk.z];
  else if(wr)g=[wr.x,wr.z];
  else if(d.tow.length)g=[K.SX,K.SZ];
  else g=[0,8];
  if(foe||wr&&!d.car)near=d.car?1:foe&&g[0]===foe.x?1.4:.4;else near=.5;
  var dx=g[0]-d.x,dz=g[1]-d.z;l=hyp(dx,dz);O.cmd(G,'D',{k:'in',x:l<near?0:dx/l,z:l<near?0:dz/l});}
/* a stand-in with a person's faults: attention wanders for a second or so now and then, and it answers back */
var LINE={D:{own:['OI! THAT WAS YOU!','STOP BOMBING ME!','I WAS STANDING THERE!'],mark:['ON IT!','OK OK!','GOING!'],stolen:['IT TOOK MY CRATE!','COME BACK!'],down:['I\'M STUCK!','HELP!'],drift:['WHAT\'S THAT OVER THERE?','WAIT, WHAT?']},C:{own:['SORRY! SORRY!','MY FAULT!','I SAID MOVE!'],stolen:['SHOOT IT! OH.','THAT WAS OURS!'],down:['GET UP!'],drift:['HANG ON...']}};
function human(G,m,dt,seat,fxs){
  m.q=(m.q||0)-dt;m.n=(m.n||6)-dt;m.dz=(m.dz||0)-dt;
  function talk(k){var L=LINE[seat][k];if(!L||m.q>0)return;m.q=3;O.say(G,seat,L[Math.floor(G.rnd()*L.length)]);}
  (fxs||[]).forEach(function(f){if(f[0]===7&&G.drv.st==='air')talk('own');else if(f[0]===8)talk('stolen');else if(f[0]===13)talk('down');else if(f[0]===9&&f[1]==='C'&&seat==='D'&&/PAD|SCRAP|CRATE|GUN/.test(f[2])){m.dz=Math.min(m.dz,0);m.n=6;talk('mark');}});
  if(m.n<=0){m.n=6+G.rnd()*8;m.dz=.7+G.rnd()*1.3;m.wx=G.rnd()-.5;m.wz=G.rnd()-.5;if(G.phase==='wave'&&G.rnd()<.3)talk('drift');}
  if(m.dz>0&&G.drv.st!=='hang'){if(seat==='D')O.cmd(G,'D',{k:'in',x:m.wx,z:m.wz});return;}
  (seat==='D'?driver:commander)(G,m,dt);}
return {commander:commander,driver:driver,human:human};
})(OW);
if(typeof module!=='undefined')module.exports=Bots;
