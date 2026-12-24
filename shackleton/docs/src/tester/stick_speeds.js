(()=>{const b=document.getElementById('stick'),k=document.getElementById('stick-knob');b.setPointerCapture=()=>{};
const R=(b.clientWidth-k.offsetWidth)/2,q=b.getBoundingClientRect(),cx=q.left+q.width/2,cy=q.top+q.height/2;
const ev=(t,f)=>b.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:cx,clientY:cy-R*f,bubbles:true,cancelable:true}));
const out=[];const sp=()=>{__pt.place(-20,20,2);__step(45);const a=player.pos.clone();__step(20,1/30);return +(Math.hypot(player.pos.x-a.x,player.pos.z-a.z)/(20/30)).toFixed(2)};
for(const f of [.1,.2,.3,.4,.5,.6,.7,.8,.85,.9,.93,.95,1,1.3]){ev('pointerdown',f);out.push(f+':'+sp());ev('pointerup',f)}
const K=(t,key)=>window.dispatchEvent(new KeyboardEvent(t,{key,bubbles:true}));
K('keydown','w');out.push('W:'+sp());K('keydown','c');K('keyup','c');out.push('C+W:'+sp());K('keydown','d');out.push('C+W+D:'+sp());K('keyup','d');K('keydown','Shift');out.push('C+Shift+W:'+sp());K('keyup','Shift');K('keydown','c');out.push('W again:'+sp());K('keyup','w');out.push('stop:'+sp());
return 'R='+R+'px '+out.join(' ')})()
