// Title and square pictures, posed in the game's own scene.  node art.js OUTDIR   (needs /tmp/dd.html, playwright, THREE_JS; ANTON=/path.ttf for the lettering)
const { chromium } = require('playwright'), fs = require('fs'), OUT = process.argv[2];
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [n, w, h] of process.argv[3] === 'covers' ? [['cover-landscape', 1920, 1080], ['cover-portrait', 800, 1200], ['cover-square', 800, 800]] : [['title', 1200, 630], ['square', 800, 800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log(e.stack)); await p.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(process.env.THREE_JS) })); await p.route('**/fonts.g*/**', r => r.abort());
    if (process.env.ANTON) await p.addInitScript(d => { const f = new FontFace('Anton', `url(data:font/ttf;base64,${d})`); document.fonts.add(f); f.load(); }, fs.readFileSync(process.env.ANTON).toString('base64'));
    await p.goto('file:///tmp/dd.html'); await p.waitForFunction(() => window.DD); await p.waitForTimeout(1200);
    await p.evaluate(s => DD.ev(s), `window.requestAnimationFrame=()=>0;window.NODRAW=1;tick=()=>{};Math.random=mulberry32(11);solo();T=1;phase='menu';const K={};
      const at2=(c,x,z,h,y,pi,ro)=>{Object.assign(c,{x,z,h,y:y||0,pitch:pi||0,roll:ro||0,vx:0,vz:0,w:0,air:false,ghost:0});};const by=k=>cars.filter(c=>c.f.k===k&&c!==me),B=by('car'),Q=by('rocket'),M2=by('bike');cars.forEach(c=>at2(c,300,300,0));
      at2(me,-.2,-.6,2.55,2.7,.16,.12);me.u=20;at2(B[0],-1.2,3.6,-2.3);at2(B[1],3.4,5.2,.5);at2(B[2],-7.5,1.2,-.7);hurt(B[0],30,.9,.3,null);hurt(B[1],34,-1,.2,null);B[1].hp=1;hurt(B[1],20,0,1,null);B[1].air=false;B[1].y=0;B[1].roll=.1;B[1].fly=null;
      at2(Q[0],10.5,-8.5,-.78);Q[0].burn=1;M2.sort((a,b)=>a.f.suit-b.f.suit);at2(M2[1],-10.5,7.5,-.78,1.6,.3);at2(M2[3],-2.2,7.6,-.5,.35,.22,.25);at2(M2[2],6.2,-3.4,-.9,0,0,-.2);at2(M2[0],8.2,8.6,-2.35);scene.traverse(o=>{const m=o.material&&o.material.map;if(m&&m.image&&m.image.width===1024)o.visible=false});at2(B[3],12,11,-2.35);at2(B[4],20,18.6,-2.35);at2(Q[1],-16,-15,-2.3);
      for(let i=0;i<10;i++)draw(1/60);scrap(1,1,4.4,0,0,26,[COL.chrome,COL.cream,COL.desertRed,COL.mustard,0x444444]);for(let i=0;i<14;i++)draw(1/60);
      const sq=${h >= w},tall=${h > w};cam.fov=tall?57:sq?50:42;cam.updateProjectionMatrix();const G2=new THREE.Vector3(tall?-13.5:sq?-13:-11.5,tall?4.6:sq?4.4:4,tall?16.5:sq?16:14);cam.position.copy(G2);cam.lookAt(tall?-2.7:sq?-2.6:-3.6,tall?5.6:sq?5.4:4,0);sun.target.position.set(0,0,0);sun.position.set(-40,70,60);draw(0);ren.setPixelRatio(2);size();cam.fov=tall?57:sq?50:42;cam.updateProjectionMatrix();ren.render(scene,cam);
      document.querySelectorAll('body>*:not(#c):not(script)').forEach(e=>e.style.display='none');
      const d=document.createElement('div');d.style.cssText='position:fixed;z-index:99;'+(sq?'left:0;right:0;top:${h > w ? 120 : 74}px;text-align:center':'right:2.5%;top:5.4%;text-align:center');d.innerHTML='<div class="logo" style="font-size:'+(sq?128:${Math.round(w * .0985)})+'px;letter-spacing:3px;-webkit-text-stroke:4px #2a1a10;text-shadow:7px 7px 0 #F2C54B,7px 7px 0 #2a1a10">DEMOLITION<br>DERBY <span class="year" style="font-size:.62em;-webkit-text-stroke:0;text-shadow:none;border-width:5px;padding:4px 20px;margin:0 0 0 6px;vertical-align:.12em">\\'76</span></div>';document.body.append(d);`);
    await p.waitForTimeout(500); await p.screenshot({ path: `${OUT}/${n}.png` }); await p.close();
  } await b.close();
})();
