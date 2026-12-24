function persist(){
  var j=JSON.stringify(SAVE);
  try{localStorage.setItem('br3',j);}catch(_){}
  try{var S=cgS();if(S)S.data.setItem('br3',j);}catch(_){}
}
SAVE.stars.length||readSave('{"unlocked":0,"stars":[]}');
var lv=Math.min(SAVE.unlocked,LEVELS.length-1),LV=LEVELS[lv],playLv=lv;

