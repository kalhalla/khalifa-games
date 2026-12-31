// quick look at the building and picking screens
module.exports=async({open,snap})=>{let p=await open(390,844,true);const t=q=>p.evaluate(q=>document.querySelector(q).click(),q);await t('#build');await t('[data-c=fill]');await p.evaluate(()=>{game.G.base.pop();game.G.base.pop();game.G.base.pop();game.startPlan('sentry')});await snap(p,'a');
 await t('[data-p=no]');await p.evaluate(()=>{game.view.jump(-20,0,240)});await snap(p,'b');await p.evaluate(()=>game.brief({by:'Khal',base:game.READY[2].base}));await t('[data-s=shut]');const a=await p.evaluate(()=>game.view.screen(44,14));await p.touchscreen.tap(a[0],a[1]);await snap(p,'c');
 // drag the field with a finger, and pinch
 const c=await p.context().newCDPSession(p),T=(type,pts)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))});const pos=()=>p.evaluate(()=>[game.view.aimAt.x,game.view.aimAt.y,game.view.aimAt.d].map(Math.round));
 console.log('camera',await pos());await T('touchStart',[[200,300]]);for(let i=1;i<9;i++)await T('touchMove',[[200,300+i*12]]);await T('touchEnd',[]);console.log('after drag',await pos());await T('touchStart',[[150,300],[250,300]]);for(let i=1;i<9;i++)await T('touchMove',[[150-i*6,300],[250+i*6,300]]);await T('touchEnd',[]);console.log('after pinch',await pos());
 // small phone
 await p.close();p=await open(360,640,true);await p.evaluate(()=>game.yard());await p.evaluate(()=>document.querySelector('[data-n=send]')&&document.querySelector('[data-c=fill]').click());await p.evaluate(()=>document.querySelector('[data-n=send]').click());await snap(p,'d')};
