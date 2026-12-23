const L = require('./lib.js'), cp = require('child_process');
L.run('pics', async (b, port) => {
  const g = await L.openPage(b, port, { w: 480, h: 400 }), dir = L.OUT + '/pics'; L.fs.rmSync(dir, { recursive: true, force: true }); L.fs.mkdirSync(dir, { recursive: true }); const done = [], failed = [];
  await g.p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important}canvas.world-canvas{visibility:visible!important}'; document.head.appendChild(st); });
  // set-up code runs, one frame settles things, then the fixed camera is set and drawn once
  const pic = async (n, setup, cam) => { const r = await g.ev(`(()=>{${setup || ''}})();${cam ? cam + ';renderer.render(scene,camera)' : 'frame(1/30);__hide();renderer.render(scene,camera)'};1`);
    if (r && r.__err) { failed.push(n + ': ' + r.__err); console.log('  NO PICTURE', n, r.__err); return; } await g.p.screenshot({ path: `${dir}/${String(done.length).padStart(2, '0')}_${n.replace(/\W+/g, '_')}.png` }); done.push(n); };
  const A = (d, e, a, f, h) => `(()=>{const p=astronautRoot.position;__orbCam([p.x,p.y+${h || 0.9},p.z],${d},${e},${a},${f || 35})})()`;
  const B = (i, d, e, a, h) => `(()=>{const p=robots[${i}].position;__orbCam([p.x,shackletonScene.getGroundY(p.x,p.z)+${h || 0.55},p.z],${d},${e},${a},35)})()`;
  await L.begin(g, true); await g.must(L.CAM);
  await pic('sitting at the tanks', '', A(4.2, 14, 150, 40, 0.8));
  await L.stand(g); await L.rescueP03(g); const line = '__line(-6,30,1.2);';
  await pic('astronaut front', line, A(3.4, 6, 60)); await pic('astronaut back', '', A(3.4, 12, 240));
  for (const [i, n] of [[0, 'P-03'], [1, 'L-07'], [2, 'M-08']]) { await pic(n + ' front', '', B(i, 2.7, 8, 60)); await pic(n + ' back', '', B(i, 2.7, 14, 240)); }
  await pic('M-08 waving', "robotStates[2].state='idle';robotStates[2].emote=null;robotEmote(2,'wave');__step(26)", B(2, 3.1, 8, 60, 0.75));
  await pic('robots walking', line + 'robots.forEach((r,i)=>{robotStates[i].scripted={x:r.position.x+Math.sin(1.2)*9,z:r.position.z+Math.cos(1.2)*9}});__step(46);window.__m=robots[1].position.clone()', '__orbCam([__m.x,shackletonScene.getGroundY(__m.x,__m.z)+0.5,__m.z],5.2,10,30,40)');
  await pic('astronaut walking', "__line(-6,30,1.2);robotStates.forEach((s,i)=>{s.scripted={x:-30,z:20+i*3}});__step(1);keys['w']=true;__step(50);", A(3.8, 6, 330) + ";keys['w']=false");
  await g.must("keys['w']=false;__step(40);1");
  await pic('astronaut carrying', `__pt.place(ICE_POCKET.x+6,ICE_POCKET.z-1);__step(2);_carryGateOK=()=>true;__pt.pick(s6.batt);if(!interact.carry)throw new Error('nothing in his hands');__pt.place(-6,30,1.2);__step(30)`, A(3.6, 8, 35));
  await g.must('putDown(ICE_POCKET.x+5.8,ICE_POCKET.z-1.4);__step(5);1');
  await pic('ship', '__pt.place(-6,30,1.2);__step(2)', '__orbCam([20,shackletonScene.getGroundY(20,-2)+3,-2],38,9,15,45)');
  await pic('Flyer', '', '__orbCam([flyerHeading.position.x,flyerHeading.position.y+0.4,flyerHeading.position.z],10,14,150,45)');
  await pic('hatch', '', '__orbCam([hatchInteract.x+1.4,shackletonScene.getGroundY(hatchInteract.x,hatchInteract.z+2)+1.5,hatchInteract.z],7.5,6,12,45)');
  await pic('tanks', '', '__orbCam([refillPanel.position.x,refillPanel.position.y+0.9,refillPanel.position.z],4.6,14,35,40)');
  await pic('ground close-up', '', '__orbCam([-9,shackletonScene.getGroundY(-9,34),34],4,28,20,45)');
  await pic('crater wall and Earth', '', '__cam([-10,shackletonScene.getGroundY(-10,40)+2,40],[-90,-15,-160],50)');
  await pic('game camera', '__line(-6,30,3.6);robotStates.forEach((s,i)=>{const px=-6+Math.sin(3.6)*(3+i)+(i-1)*1.6,pz=30+Math.cos(3.6)*(3+i);s.scripted={x:px,z:pz};s.pos.set(px,shackletonScene.getGroundY(px,pz),pz)});__step(40)');
  await g.must('robotStates.forEach(s=>s.scripted=null);1'); await L.enterWreck(g);
  for (const [n, x] of [['flight deck', 6], ['crew quarters', 15.5], ['life support', 27], ['cargo bay', 50]]) await pic('inside ' + n, `__pt.place(WL_ORIGIN.x+${x},WL_ORIGIN.z,1.57);__step(60)`);
  const files = L.fs.readdirSync(dir).filter(f => f.endsWith('.png')).sort().map(f => dir + '/' + f);
  cp.execFileSync('python3', [__dirname + '/sheet.py', L.OUT + '_sheet.jpg', '4', ...files]);
  return { views: done, failed, sheet: L.OUT + '_sheet.jpg', errors: g.log.errors };
});
