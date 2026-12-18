import {C,KINDS,TEAMS,MODES} from './sim.mjs'
import {PILOT_HEX,FOE_HEX} from './view.mjs'
const $=id=>document.getElementById(id)
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e}
export function createHud(){
 const cards=new Map(),tags=new Map()
 let bannerUntil=0,lastCount=0
 function build(s){
  $('cardsL').innerHTML='';$('cardsR').innerHTML='';cards.clear();$('tags').innerHTML='';tags.clear()
  document.body.dataset.seats=s.pilots.filter(p=>p.kind==='pilot').length
  for(const p of s.pilots.filter(p=>p.kind==='pilot')){
   const c=el('div','card',`<div class="l"><span><b>P${p.slot+1}</b>${p.name}</span><em></em></div><div class="bar hp"><i></i></div><div class="bar dash"><i></i></div>`)
   c.style.setProperty('--c',PILOT_HEX[p.slot]);(p.team?$('cardsR'):$('cardsL')).append(c)
   cards.set(p.id,{c,em:c.querySelector('em'),hp:c.querySelector('.hp'),hpi:c.querySelector('.hp i'),ds:c.querySelector('.dash'),dsi:c.querySelector('.dash i')})
  }
 }
 function tag(p){
  let t=tags.get(p.id);if(t)return t
  const pilot=p.kind==='pilot',e=el('div','tag'+(p.kind==='boss'?' big':''),(pilot?'P'+(p.slot+1):p.kind==='boss'?'BULL OF HEAVEN':'')+'<div class="bar"><i></i></div>')
  e.style.setProperty('--c',pilot?PILOT_HEX[p.slot]:FOE_HEX);$('tags').append(e);t={e,i:e.querySelector('i')};tags.set(p.id,t);return t
 }
 function banner(title,sub,secs){$('btitle').textContent=title;$('bsub').textContent=sub||'';$('banner').classList.add('on');bannerUntil=performance.now()+secs*1000}
 function update(s,view,sound){
  for(const p of s.pilots){
   const c=cards.get(p.id)
   if(c){const f=p.hp/p.maxHp;c.em.textContent=p.alive?Math.ceil(p.hp):'DOWN';c.hpi.style.transform=`scaleX(${f})`;c.hp.classList.toggle('low',f<.3)
    const d=1-p.dashCd/C.DASH_CD;c.dsi.style.transform=`scaleX(${d})`;c.ds.classList.toggle('full',d>=1);c.c.classList.toggle('down',!p.alive)}
   const t=tag(p),k=KINDS[p.kind],[x,y,ok]=view.screen(p.x,p.y,10.4*C.MEK*k.scale)
   const show=ok&&(p.alive||(p.kind==='pilot'&&s.mode==='coop'))
   t.e.style.display=show?'':'none'
   if(show){t.e.style.transform=`translate(${x.toFixed(1)}px,${(y-16).toFixed(1)}px)`;t.i.style.transform=`scaleX(${p.alive?p.hp/p.maxHp:p.revive/C.REVIVE_T})`}
  }
  for(const [id,t] of tags)if(!s.pilots.some(p=>p.id===id)){t.e.remove();tags.delete(id)}
  const sec=Math.ceil(s.timer);$('clock').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');$('clock').classList.toggle('low',sec<=10&&s.phase==='play')
  $('score').innerHTML=s.mode==='coop'?`Wave <b>${s.wave+1}</b>of 3`:`${TEAMS[0]}<b>${s.score[0]}</b>–<b>${s.score[1]}</b>${TEAMS[1]}`
  if(s.phase==='intro'){
   const n=Math.ceil(s.phaseT/.8);if(n!==lastCount&&n<=3){lastCount=n;sound.play('tick')}
   $('bsub').textContent=n<=3?String(n):'Get ready';$('banner').classList.add('on');bannerUntil=performance.now()+300
  }else lastCount=0
  if(performance.now()>bannerUntil)$('banner').classList.remove('on')
 }
 function events(s,list){
  for(const e of list){
   if(e.type==='round'){build(s);banner(e.banner,'Get ready',C.INTRO)}
   else if(e.type==='go')banner(s.mode==='coop'?'Hold the gate':'Fight','',.8)
   else if(e.type==='end')banner(e.banner,e.why,C.OUTRO)
  }
 }
 function result(s){
  const r=s.result;$('rtitle').textContent=r.title;$('rwhy').textContent=r.why
  const coop=s.mode==='coop',t=$('rtable');t.innerHTML=''
  t.append(el('div','rrow head',`<span>Pilot</span><span>Damage</span><span>Accuracy</span><span>Kills</span><span>${coop?'Revives':'Armour'}</span>`))
  for(const p of s.pilots.filter(p=>p.kind==='pilot')){
   const row=el('div','rrow',`<span><b>P${p.slot+1}</b>${p.name}</span><span>${Math.round(p.st.dmg)}</span><span>${p.st.shots?Math.round(100*p.st.hits/p.st.shots)+'%':'–'}</span><span>${p.st.kills}</span><span>${coop?p.st.revives:Math.ceil(p.hp)}</span>`)
   row.style.setProperty('--c',PILOT_HEX[p.slot]);t.append(row)
  }
 }
 return {build,update,events,result,banner}
}
