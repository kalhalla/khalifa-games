const L = require('./lib.js');
L.run('faults', async (b, port) => {
  const g = await L.openPage(b, port, { w: 300, h: 200 }), R = { sections: {} };
  await L.begin(g); await g.must(L.CAM); await g.must(L.fs.readFileSync(__dirname + '/faults_page.js', 'utf8'));
  // each section on its own: one that throws is UNTESTED, the rest still count
  const sec = async (k, src) => { const t = Date.now(), r = await g.ev(src); R.sections[k] = r && r.__err ? { __err: r.__err } : r; console.log(' ', k, r && r.__err ? 'ERR ' + r.__err : ((Date.now() - t) / 1000).toFixed(1) + ' s'); };
  await g.must('__line(-6,30,1.2);frame(1/30);1');
  await sec('bodies', '__F.bodies()');
  await sec('geometry', '__F.geometry()'); await sec('ground', '__F.ground()'); await sec('names', '(()=>{_seatBones();_reachFindBones();return __F.names()})()'); await sec('frozen', '__F.frozen()');
  // rocks are lumps pushed into each other on purpose, all one colour: leave them out
  const rock = 'o=>{const m=Array.isArray(o.material)?o.material[0]:o.material;return m===boulderFloorMat||m===boulderMat||o===earth}';
  for (const [k, r] of [['coplanar_ship', 'starship'], ['coplanar_flyer', 'flyerHeading'], ['coplanar_station', 'refillPanel'], ['coplanar_P03', 'robots[0]'], ['coplanar_L07', 'robots[1]'], ['coplanar_M08', 'robots[2]'], ['coplanar_astronaut', 'astronautRoot']]) await sec(k, `__F.coplanar(${r})`);
  await sec('coplanar_crater', `__F.coplanar(scene,o=>{const s=${rock};if(s(o)||o.getWorldPosition(new THREE.Vector3()).x>1000)return true;for(let p=o;p;p=p.parent)if(p===starship||p===flyerHeading||p===refillPanel||p===astronautRoot||robots.includes(p)||p===wreckLevel.root)return true;return false})`);
  // long walks: every kind of footprint must stay one draw call however far they go
  await sec('prints', `(()=>{const inScene=o=>{for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===scene)return true}return false},count=()=>[footprints,robotFootprints].map(L=>L.filter(o=>inScene(o)&&(!o.isInstancedMesh||o.count>0)).length),marks=()=>[footprints,robotFootprints].map(L=>L.reduce((s,o)=>s+(o.isInstancedMesh?o.count:inScene(o)?1:0),0));
    const calls=()=>{__cam([-6,shackletonScene.getGroundY(-6,30)+14,56],[-6,-35,30],50);const v=[astronautRoot,...robots].map(o=>[o,o.visible]);v.forEach(([o])=>o.visible=false);renderer.info.autoReset=false;renderer.info.reset();renderer.render(scene,camera);renderer.info.autoReset=true;v.forEach(([o,s])=>o.visible=s);return renderer.info.render.calls};
    __line(-6,30,1.2);const c0=calls(),m0=marks(),from=robots.map(r=>r.position.clone());let dist=0;
    for(let leg=0;leg<8;leg++){robotStates.forEach((s,i)=>{s.scripted={x:-6+(leg%2?-9:9),z:26+i*3}});const a=robots.map(r=>r.position.clone());for(let k=0;k<30;k++){keys['w']=true;if(k%10===0)player.pos.set(-6,shackletonScene.getGroundY(-6,36),36);__step(45);keys['w']=false}robots.forEach((r,i)=>dist+=r.position.distanceTo(a[i]))}
    robotStates.forEach(s=>s.scripted=null);const c=count(),m=marks();return {drawObjects:{astronaut:c[0],robots:c[1]},printsBefore:m0,printsAfter:m,metresWalked:Math.round(dist),callsBefore:c0,callsAfter:calls()}})()`);
  await g.p.evaluate(() => window.__shk("__step(5)"));
  await L.enterWreck(g); await g.must('__pt.place(WL_ORIGIN.x+28,WL_ORIGIN.z);__step(30);frame(1/30);1');
  await sec('colliders', '__F.colliders()'); await sec('coplanar_interior', '__F.coplanar(scene,o=>o.getWorldPosition(new THREE.Vector3()).distanceTo(WL_ORIGIN)>150)');
  for (const k in R.sections) if (/^coplanar_(interior)$/.test(k) && R.sections[k].rows) R.sections[k].note = 'positions are world; take 3000 off x and z for the look tool';
  const pc = g.log.logs.map(t => /\[wreck\] prop colliders: (\d+)/.exec(t)).find(Boolean); R.propColliders = pc ? +pc[1] : null;
  R.errors = [...new Set(g.log.errors)]; R.warnings = [...new Set(g.log.warnings)]; return R;
});
