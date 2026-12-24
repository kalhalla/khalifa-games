// What travels in a duel link. Everything after the # is one packed object:
//  {v, n: defender's name, s: seed, t: region of Mars, c: defence plan, f: defender's three vehicle picks}  and, once the battle is fought,
//  r: {a: attacker's name, w: winner (0 attacker, 1 defender), y: why, t: seconds, l: [attackers left, defenders left], b: beacon %, k: attempt, f: attacker's picks, o: orders}
// Orders are flat numbers, five per order: ticks since the last one, cohort*3+kind, x, y, chased cohort+1.
import {fixPlan,order,SQUADS} from './sim.mjs'
import {fixPicks,DEF_V,ATT_V} from './fleet.mjs'
import {REGIONS} from './regions.mjs'
const KINDS=['advance','hold','retreat'],WHY=['beacon','wiped','time']
// links from earlier builds had other squads and smaller ground, so they cannot be played now
export const VERSION=4
export const MAX_ORDERS=160
const int=(v,lo,hi)=>{v=Math.round(+v);return Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):lo}
export const cleanName=v=>String(v==null?'':v).replace(/[^\p{L}\p{N} .'-]/gu,'').replace(/\s+/g,' ').trim().slice(0,14)
export function pack(o){
 const b=new TextEncoder().encode(JSON.stringify(o));let s='';for(const c of b)s+=String.fromCharCode(c)
 return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
export function unpack(text){
 try{
  const s=atob(String(text).replace(/-/g,'+').replace(/_/g,'/')),b=Uint8Array.from(s,c=>c.charCodeAt(0)),o=JSON.parse(new TextDecoder().decode(b))
  if(o&&o.v>0&&o.v<VERSION)return {old:true}
  if(!o||o.v!==VERSION)return null
  const d={v:VERSION,f:fixPicks(o.f,DEF_V),n:cleanName(o.n)||'A stranger',s:int(o.s,1,0xffffff),t:int(o.t,0,REGIONS.length-1),c:null,r:null};d.c=fixPlan(o.c,REGIONS[d.t].place)
  if(o.r&&typeof o.r==='object'){
   const r=o.r,raw=Array.isArray(r.o)?r.o.slice(0,MAX_ORDERS*5):[]
   d.r={a:cleanName(r.a)||'A stranger',w:int(r.w,0,1),y:int(r.y,0,2),t:int(r.t,0,999),l:[int(r.l&&r.l[0],0,999),int(r.l&&r.l[1],0,999)],b:int(r.b,0,100),k:int(r.k,1,99),f:fixPicks(r.f,ATT_V),
    o:raw.length%5?[]:raw.map((v,i)=>i%5===0?int(v,0,99999):i%5===1?int(v,0,SQUADS*3-1):i%5===4?int(v,0,SQUADS*2):int(v,-150,150))}
  }
  return d
 }catch{return null}
}
export const whyCode=w=>Math.max(0,WHY.indexOf(w)),whyName=i=>WHY[i]||'time'
// record a player's order as it is given; returns false once the log is full
export function logOrder(log,s,cid,kind,x,y,chase){
 if(log.list.length>=MAX_ORDERS*5)return false
 log.list.push(s.tick-log.last,cid*3+KINDS.indexOf(kind),x==null?0:Math.round(x),y==null?0:Math.round(y),chase+1);log.last=s.tick;return true
}
// turn a flat log back into [{tick, cid, kind, x, y, chase}]
export function readOrders(flat){
 const out=[];let t=0
 for(let i=0;i+4<flat.length;i+=5){t+=flat[i];const k=flat[i+1]%3;out.push({tick:t,cid:Math.floor(flat[i+1]/3),kind:KINDS[k],x:k?null:flat[i+2],y:k?null:flat[i+3],chase:flat[i+4]-1})}
 return out
}
export function applyOrder(s,o){
 const c=s.cohorts[o.cid];if(!c||c.team!==0)return
 const e=o.chase>=0?s.cohorts[o.chase]:null
 if(o.kind==='advance')order(s,o.cid,'advance',o.x,o.y,e&&e.team===1&&e.alive?o.chase:-1);else order(s,o.cid,o.kind)
 c.broken=false
}
