var SAVE={unlocked:0,stars:[],best:[],cr:0,up:{}};
function int(v,lo,hi){v=Math.floor(+v);return isFinite(v)?Math.max(lo,Math.min(hi,v)):lo;}
/* saves from before v5 had five levels and no credits: they are widened, never thrown away */
function readSave(raw){try{
  var sv=JSON.parse(raw||'null');if(!sv||typeof sv.unlocked!=='number'||!Array.isArray(sv.stars))return;
  var o={unlocked:int(sv.unlocked,0,LEVELS.length),stars:[],best:[],cr:int(sv.cr,0,9999999),up:{}},i;
  for(i=0;i<LEVELS.length;i++){o.stars.push(int(sv.stars[i],0,3));o.best.push(sv.best&&+sv.best[i]>0?+sv.best[i]:0);}
  UPG.forEach(function(u){o.up[u.id]=int(sv.up&&sv.up[u.id],0,u.cost.length);});
  if(sv.day&&typeof sv.day.k==='number'&&sv.day.best>0)o.day=sv.day;if(sv.tut)o.tut=1;if(sv.run&&+sv.run.v>0)o.run={v:int(sv.run.v,0,1e9),n:int(sv.run.n,0,9999)};if(sv.set)o.set=sv.set;
  SAVE=o;
}catch(_){}}
/* ---------- upgrades: bought with credits, kept for good. Each person uses their own; the crew upgrade is the host's ---------- */
var UPG=[
  {id:'drill',n:'Drill bit',d:'Cracks seams faster',cost:[80,150,260,420,640]},
  {id:'jet',n:'Jetpack',d:'Pulls harder, flies quicker',cost:[80,150,260,420,640]},
  {id:'rope',n:'Harpoon line',d:'Longer reach, and small rocks can\'t cut it',cost:[80,150,260,420,640]},
  {id:'suit',n:'Padded suit',d:'Rocks and hazards knock you about less',cost:[80,150,260,420,640]},
  {id:'crew',n:'Crew training',d:'Your bots drill faster and wander off less',cost:[80,150,260,420,640]}
];
function upv(p,id){if(p.remote)return p.up?int(p.up[id],0,5):0;return p===ME()&&NET.role!=='client'?SAVE.up[id]|0:0;}
function upList(){return UPG.map(function(u){return SAVE.up[u.id]|0;});}
function upFrom(a){var o={};UPG.forEach(function(u,i){o[u.id]=int(a&&a[i],0,5);});return o;}
function upCost(id){for(var i=0;i<UPG.length;i++)if(UPG[i].id===id){var l=SAVE.up[id]|0;return l<UPG[i].cost.length?UPG[i].cost[l]:0;}return 0;}
function buy(id){var c=upCost(id);if(!c||SAVE.cr<c)return false;SAVE.cr-=c;SAVE.up[id]=(SAVE.up[id]|0)+1;persist();return true;}
function reachOf(p){return RANGE+1.6*upv(p,'rope');}
/* what a run pays. Losing still pays a little, so no attempt is wasted. */
function payFor(win,i,n,old,first,freed){
  if(!win)return {base:freed?18:6,stars:0,first:0,total:freed?18:6};
  var o={base:30+5*i,stars:10*n+20*Math.max(0,n-old),first:first?40:0};o.total=o.base+o.stars+o.first;return o;
}
try{readSave(localStorage.getItem('br3'));}catch(_){}
/* ---------- daily contract: one seeded job a day, the same for everyone, with a best time and a streak ---------- */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;var q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296;};}
var MODS=[
  {n:'Rock storm',h:'Rocks come through twice as often today. Watch the red rings.'},
  {n:'Heavy stone',h:'Today\'s diamond is dense: slow to get moving, and slow to stop.'},
  {n:'Long haul',h:'The ship is parked a long way out today.'},
  {n:'Tight clock',h:'Only sixty seconds on the clock today.'},
  {n:'Boulders',h:'The rocks are much bigger today. Give them room.'},
  {n:'Geyser day',h:'A geyser blows across the lane today. Ride it, or wait for it.'}
];
function dayKey(off){var d=new Date();d.setDate(d.getDate()+(off||0));return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate();}
function genDaily(seed){
  var R=mulberry32(seed),r=Math.round((1.3+R()*1.0)*10)/10,sd=17+Math.floor(R()*9),inc=9+R()*5,mod=Math.floor(R()*MODS.length)%MODS.length;
  var m=Math.round(4.4*r*r+1.5),limit=100,rk=0;
  if(mod===0)inc*=0.5;else if(mod===1)m=Math.min(24,Math.round(m*1.6));else if(mod===2)sd+=7;else if(mod===3){limit=60;sd=Math.min(sd,21);}else if(mod===4)rk=0.9;else if(mod===5)sd=Math.max(sd,23);
  return {n:MODS[mod].n,r:r,m:m,sd:sd,limit:limit,inc:inc,distract:0.1,par:Math.round(14+0.05*m*m+Math.max(0,sd-20)*0.6),rk:rk,seed:seed,haz:mod===5?[{k:'vent',x:5.6,z:-9.5,d:-0.42,len:15,T:9,on:3,warn:2.2,off:1}]:null,
          seams:r<1.5?2:(r<2.05?3:4),work:3.2,sec:seed%SECTORS.length,tier:Math.max(1,Math.min(4,Math.round((r-1)/0.375))),hint:MODS[mod].h+' One contract a day, the same for every crew.'};
}
var DAILY={on:false,lv:null};
function dailyBest(){var d=SAVE.day;return d&&d.k===dayKey(0)?+d.best:0;}
function dailyStreak(){var d=SAVE.day;return d&&(d.k===dayKey(0)||d.k===dayKey(-1))?(d.streak|0):0;}
/* returns true when this is a new best for today */
function dailyRecord(seed,tm){
  var K=dayKey(0),d=SAVE.day;
  if(seed!==K||!(tm>0))return false;
  if(d&&d.k===K){if(tm<d.best){d.best=tm;persist();return true;}return false;}
  SAVE.day={k:K,best:tm,streak:(d&&d.k===dayKey(-1)?(d.streak|0)+1:1)};persist();return true;
}
function cleanName(v){return String(v==null?'':v).replace(/[<>&"'`\\\u0000-\u001f]/g,'').trim().slice(0,16);}
/* CrazyGames SDK wrapper. Every call is guarded: outside their portal the game behaves exactly as before. */
var CG={on:false,inst:false,room:'',name:''};
function cgS(){try{return CG.on&&window.CrazyGames&&window.CrazyGames.SDK;}catch(_){return null;}}
/* tell the portal when play starts and stops, once per change, and catch up if their SDK was late */
var cgWant=false,cgSent=false;
function cgPlay(on){cgWant=!!on;cgSync();}
function cgSync(){try{var S=cgS();if(!S||cgWant===cgSent)return;cgSent=cgWant;if(cgWant)S.game.gameplayStart();else S.game.gameplayStop();}catch(_){}}
function cgInit(done){
  var fin=false;function end(){if(!fin){fin=true;done();}}
  if(!CGHOST){end();return;}
  setTimeout(end,2500);
  function go(){
    var S=null;try{S=window.CrazyGames&&window.CrazyGames.SDK;}catch(_){}
    if(!S){end();return;}
    try{Promise.resolve(S.init()).then(function(){
      var late=fin,far;
      try{var env=S.environment;CG.on=(env==='crazygames'||env==='local');}catch(_){}
      if(CG.on){
        try{S.game.loadingStart();}catch(_){}
        try{CG.room=String(S.game.getInviteParam('roomId')||'');}catch(_){}
        try{CG.inst=!!S.game.isInstantMultiplayer;}catch(_){}
        /* if play had already begun, only take the portal's save when it is further on than ours */
        try{far=S.data.getItem('br3');if(!late)readSave(far);else{var q=JSON.parse(far||'null');if(q&&q.unlocked>SAVE.unlocked){readSave(far);}else persist();}}catch(_){}
        try{SND.cgMute=!!S.game.settings.muteAudio;sndApply();}catch(_){}
        try{S.game.addSettingsChangeListener(function(st){SND.cgMute=!!(st&&st.muteAudio);sndApply();});}catch(_){}
        try{S.game.addJoinRoomListener(function(ip){joinInvite(ip&&ip.roomId);});}catch(_){}
        try{Promise.resolve(S.user.getUser()).then(function(u){if(u&&u.username)CG.name=cleanName(u.username);}).catch(function(){});}catch(_){}
        if(late){try{S.game.loadingStop();}catch(_){}cgSync();if(CG.room)joinInvite(CG.room);}
      }
      end();
    }).catch(end);}catch(_){end();}
  }
  if(CGLOAD.ok)go();else CGLOAD.cb=go;
}

