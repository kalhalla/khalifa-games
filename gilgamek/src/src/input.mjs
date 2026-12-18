// Polls keyboard, gamepads and touch into one {x,y,fire,dash} per seat, in screen axes (x right, y up).
const KEYS=[
 {up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',fire:'Space',dash:'ShiftLeft',label:'WASD · Space · L-Shift'},
 {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',fire:'Enter',dash:'ShiftRight',label:'Arrows · Enter · R-Shift'},
 {up:'KeyI',down:'KeyK',left:'KeyJ',right:'KeyL',fire:'KeyO',dash:'KeyU',label:'IJKL · O · U'},
 {up:'KeyT',down:'KeyG',left:'KeyF',right:'KeyH',fire:'KeyR',dash:'KeyY',label:'TFGH · R · Y'}]
export const keyLabel=i=>KEYS[i].label
const used=new Set(KEYS.flatMap(k=>Object.values(k)).filter(v=>v.length<12&&!v.includes('·')))
export function createInput(){
 const down=new Set(),touch={x:0,y:0,fire:false,dash:false,id:-1,ox:0,oy:0},look={dx:0,mouse:false}
 const stick=document.getElementById('stick'),nub=document.getElementById('nub'),zone=document.getElementById('touch')
 addEventListener('keydown',e=>{if(used.has(e.code)||e.code==='Escape'||e.code==='KeyP'){down.add(e.code);if(document.body.dataset.scene==='match')e.preventDefault()}})
 addEventListener('keyup',e=>down.delete(e.code))
 addEventListener('blur',()=>{down.clear();touch.x=touch.y=0;touch.fire=touch.dash=false})
 const place=(x,y)=>{stick.style.left=x+'px';stick.style.top=y+'px'}
 const pad=document.getElementById('pad')
 pad.addEventListener('pointerdown',e=>{if(touch.id>=0)return;touch.id=e.pointerId;pad.setPointerCapture(e.pointerId);touch.ox=e.clientX;touch.oy=e.clientY;place(e.clientX,e.clientY);stick.classList.add('on');e.preventDefault()})
 pad.addEventListener('pointermove',e=>{if(e.pointerId!==touch.id)return
  let dx=e.clientX-touch.ox,dy=e.clientY-touch.oy;const R=46,l=Math.hypot(dx,dy)
  if(l>R){touch.ox+=dx*(1-R/l);touch.oy+=dy*(1-R/l);place(touch.ox,touch.oy);dx*=R/l;dy*=R/l}
  touch.x=dx/R;touch.y=-dy/R;nub.style.transform=`translate(${dx}px,${dy}px)`})
 const lift=e=>{if(e.pointerId!==touch.id)return;touch.id=-1;touch.x=touch.y=0;nub.style.transform='';stick.classList.remove('on')}
 pad.addEventListener('pointerup',lift);pad.addEventListener('pointercancel',lift)
 for(const [id,key] of [['tfire','fire'],['tdash','dash']]){const b=document.getElementById(id)
  let lx=0;b.addEventListener('pointerdown',e=>{b.setPointerCapture(e.pointerId);touch[key]=true;b.classList.add('on');lx=e.clientX;e.preventDefault()})
  b.addEventListener('pointermove',e=>{if(touch[key]){look.dx+=(e.clientX-lx)*.0075;lx=e.clientX}})
  const up=()=>{touch[key]=false;b.classList.remove('on')};b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)}
 // turning the aim: drag on the right of the screen, or the mouse once the page has captured it
 const lk=document.getElementById('look');let lid=-1,llx=0
 lk.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;lid=e.pointerId;llx=e.clientX;lk.setPointerCapture(e.pointerId);e.preventDefault()})
 lk.addEventListener('pointermove',e=>{if(e.pointerId===lid){look.dx+=(e.clientX-llx)*.0075;llx=e.clientX}})
 const lup=e=>{if(e.pointerId===lid)lid=-1};lk.addEventListener('pointerup',lup);lk.addEventListener('pointercancel',lup)
 addEventListener('mousemove',e=>{if(document.pointerLockElement)look.dx+=e.movementX*.0032})
 addEventListener('mousedown',e=>{if(document.pointerLockElement&&e.button===0)look.mouse=true});addEventListener('mouseup',()=>look.mouse=false)
 const pads=()=>[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean)
 function fromKeys(list){
  const o={x:0,y:0,fire:false,dash:false}
  for(const i of list){const k=KEYS[i];o.x+=(down.has(k.right)?1:0)-(down.has(k.left)?1:0);o.y+=(down.has(k.up)?1:0)-(down.has(k.down)?1:0);o.fire=o.fire||down.has(k.fire);o.dash=o.dash||down.has(k.dash)}
  return o
 }
 function fromPad(n){
  const g=pads().find(p=>p.index===n),o={x:0,y:0,fire:false,dash:false,pause:false};if(!g)return o
  const dz=v=>Math.abs(v)<.22?0:v,b=i=>!!(g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.4))
  o.x=dz(g.axes[0]||0)+(b(15)?1:0)-(b(14)?1:0);o.y=-dz(g.axes[1]||0)+(b(12)?1:0)-(b(13)?1:0)
  o.fire=b(0)||b(7);o.dash=b(1)||b(6);o.pause=b(9);return o
 }
 return {
  pads,touch,look,key:c=>down.has(c),takeLook(){const v=look.dx;look.dx=0;return v},padLook(n){const g=pads().find(p=>p.index===n);const v=g?g.axes[2]||0:0;return Math.abs(v)<.2?0:v},
  // seats: array of 'keys' | 'pad<N>' | 'touch' | 'cpu'
  read(seats){
   const keySeats=seats.map((s,i)=>s==='keys'?i:-1).filter(i=>i>=0)
   return seats.map((s,i)=>s==='keys'?fromKeys(keySeats.length===1?[0,1]:[i]):s==='touch'?{x:touch.x,y:touch.y,fire:touch.fire,dash:touch.dash}:s.startsWith('pad')?fromPad(+s.slice(3)):null)
  },
  firePressed(i){return down.has(KEYS[i].fire)},
  pausePressed(){return down.has('Escape')||down.has('KeyP')||pads().some(g=>g.buttons[9]&&g.buttons[9].pressed)},
  anyPadButton(){for(const g of pads())if(g.buttons[0]&&g.buttons[0].pressed)return g.index;return -1}
 }
}
