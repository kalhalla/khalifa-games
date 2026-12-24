// Tests for the bond director. Run (takes the render lock):
//   flock /tmp/team.lock timeout 1500 node /home/claude/team/out_bond/test.js bond [pinned matrix cuts press prompts play save thanks outside cost]
const only = process.argv.slice(3); process.argv.length = 3; process.env.BSITE = process.argv[2];
const L = require('/home/claude/team/tester/lib.js'), { sleep } = L, want = n => !only.length || only.includes(n);
let bad = 0; const check = (n, ok, info) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + n + (info === undefined ? '' : '  ' + (typeof info === 'string' ? info : JSON.stringify(info)))); };
const SAVE = cp => ({ 'shackleton.save.v1': JSON.stringify({ v: 1, cp, bond: null }) });
// helpers in the page
const LIB = `window.__b=(()=>{
  const G=[-6,30];
  const settled=()=>!bond.cur&&robotMinds.M.every(m=>!m.held||m.i===bond.waiting)&&[0,1,2].every(i=>!robotActs.active(i))&&!eliasActs.active;
  robotCues.greeted.fill(true);robotCues.nudgeT=1e9;const put=(i,d,side)=>{const r=robotStates[i],h=player.heading+(side||0),x=player.pos.x+Math.sin(h)*d,z=player.pos.z+Math.cos(h)*d;r.scripted=null;r.emote=null;robotMinds.M[i].intent='rest';robotMinds.M[i].handled=null;r.pos.set(x,shackletonScene.getGroundY(x,z),z);r.heading=h+Math.PI;r.state='idle';r.stateTimer=1;r.target=null;robots[i].position.copy(r.pos)};
  const away=(...no)=>{let k=0;for(let i=0;i<3;i++)if(!no.includes(i)){put(i,60+5*k++,2.6)}};
  const ground=(x,z)=>{jumpPhase=null;runJump=false;for(const k in keys)keys[k]=false;rescueSit.active=false;astroSeat.want=false;refill.connected=false;__pt.place(x===undefined?G[0]:x,z===undefined?G[1]:z,1.2);oxygen.capacity=120;oxygen.percent=110;__step(90);};
  const aff=(i,a)=>{robotMinds.M[i].affinity=a;robotMinds.M[i].base=Math.min(.7,a)};
  const until=(f,n)=>{for(let k=0;k<n;k++){if(f())return k/30;__step(1)}return f()?n/30:-1};
  const focus=()=>interact.focus?[String(typeof interact.focus.key==='string'?interact.focus.key:'thing'),String(typeof interact.focus.label==='function'?interact.focus.label():interact.focus.label).replace(/<br>/g,' · ').replace(/<[^>]*>|&nbsp;/g,'')]:null;
  return {settled,put,away,ground,aff,until,focus};})();1`;
L.run('bond_test', async (b, port) => {
  const errs = [];
  const open = async (cp) => { const g = await L.openPage(b, port, { storage: cp ? SAVE(cp) : null }); await g.must(LIB);
    if (!cp) { await L.begin(g, true); await L.stand(g); }
    else { await sleep(1500); await g.p.keyboard.press('Enter'); for (let k = 0; k < 8; k++) { await g.must('__step(60);1'); await sleep(350); } await L.stand(g); }
    return g; };
  const done = async g => { errs.push(...g.log.errors, ...g.log.warnings.filter(w => /bond|acts|minds|elias/.test(w))); await g.p.close(); };

  if (want('pinned')) { console.log('PINNED: P-03 still on the stack'); const g = await open();
    const r = await g.must(`(()=>{const n=bond.log.length;__b.ground();__b.put(1,1.2);__b.put(2,1.4,.6);const seen={};for(let k=0;k<60*30;k++){if(k%60===0){__b.put(1,1.2)}oxygen.percent=40;__step(1);const f=__b.focus();if(f)seen[f[0]]=1}return {pinned:!!robotStates[0].pinned,moments:bond.log.length-n,cur:!!bond.cur,seen:Object.keys(seen)}})()`);
    check('nothing in 60 s with him beside them', r.pinned && r.moments === 0 && !r.cur && !r.seen.some(k => /^bond/.test(k)), r); await done(g); }

  if (want('matrix') || want('cuts') || want('press') || want('save') || want('cost') || want('play') || want('outside')) {
    const g = await open('rescued'); await g.must('robotCues.greeted.fill(true);__b.ground();1');
    console.log('state', JSON.stringify(await g.must('({s:__pt.state(),b:bond.blocked(),F:bond.F})')));
    if (want('matrix')) { console.log('EVERY VERB, EVERY ROBOT, THREE STAGES');
      const r = await g.must(`(()=>{const out=[];for(let i=0;i<3;i++)for(const a of [.3,.55,.9])for(const v in bond.VERB){if(v==='thank'&&i!==1)continue;
        bond.cut('test');__b.ground();__b.away(i);__b.put(i,1.4);__b.aff(i,a);__step(2);const n=bond.log.length,ok=bond.direct(i,v);const t=ok?__b.until(()=>!bond.cur,450):-2;__step(3);
        const e=bond.log[n];out.push([i,a,v,ok,t,e&&e.cut||'',__b.settled(),robotStates[i].state,dist0(i)])}
        function dist0(i){return +Math.hypot(robotStates[i].pos.x-player.pos.x,robotStates[i].pos.z-player.pos.z).toFixed(2)}return out})()`);
      const f = r.filter(x => !x[3] || x[4] < 0.3 || x[4] > 12 || x[5] || !x[6]); check(r.length + ' runs start, end by themselves within 12 s, leave nothing behind', !f.length, f.length ? f.slice(0, 12) : 'longest ' + Math.max(...r.map(x => x[4])).toFixed(1) + ' s, shortest ' + Math.min(...r.map(x => x[4])).toFixed(1) + ' s'); }
    if (want('press')) { console.log('THE PROMPT');
      let r = await g.must(`(()=>{bond.cut('t');const out={};__b.ground();__b.away(2);__b.put(2,1.3);__b.aff(2,.5);__step(180);__b.put(2,1.3);__step(3);out.focus=__b.focus();out.n=bond.log.length;
        interact.down=true;interact.firedThisPress=false;__step(4);interact.down=false;__step(3);out.tap=bond.cur&&bond.cur.id;__step(3);out.during=__b.focus();__b.until(()=>!bond.cur,400);out.pad1=wristPad.open;
        __step(200);__b.put(2,1.3);__step(3);out.focus2=__b.focus();interact.down=true;interact.firedThisPress=false;__step(6);out.holding=__b.focus();__step(14);interact.down=false;out.pad=wristPad.open;__step(3);out.cur=!!bond.cur;closeWristPad();
        __b.away(2);__b.put(2,5);__step(200);__step(1400);robotStates[2].emote=null;__b.put(2,5);__step(30);out.far=__b.focus();return out})()`);
      check('tap does the verb, no prompt during it', r.focus && /^bond2$/.test(r.focus[0]) && r.tap === 'direct' && !r.during && !r.pad1, r); check('hold asks', r.pad && !r.cur && /^ask/.test(r.holding[1])); check('wave from 5 m', r.far && r.far[1] === 'wave');
      r = await g.must(`(()=>{const out={};for(let i=0;i<3;i++)for(const a of [.3,.55,.9]){__b.ground();__b.away(i);__b.aff(i,a);const k=i+'@'+a;out[k]=[];for(let n=0;n<5;n++){for(let j=0;j<300;j++){if(j%20===0)__b.put(i,1.2);__step(1)}const f=__b.focus();out[k].push(f&&f[1].split(' · ')[0]);bond.F[i].n++;__step(2)}}return out})()`);
      for (const k in r) console.log('       ' + k + ': ' + r[k].join(' | '));
      check('the verb varies', Object.values(r).every(v => new Set(v).size >= 2)); }
    if (want('cuts')) { console.log('INTERRUPTIONS');
      const how = { walk: `keys['w']=true`, jump: `keys[' ']=true`, blackout: `oxygen.percent=0.001`, memory: `const ia=shackletonMemory.isActive;shackletonMemory.isActive=()=>true;__step(1);shackletonMemory.isActive=ia`, low: `oxygen.percent=oxygen.capacity*.19`, scene: `robotStates[1].scripted={x:robotStates[1].pos.x,z:robotStates[1].pos.z}`, pad: `uiPanelOpen=true` };
      for (const k in how) for (const v of ['kneel', 'claw', 'sit']) {
        const r = await g.must(`(()=>{bond.cut('t');__b.ground();__b.away(1);__b.put(1,1.3);__b.aff(1,.9);__step(2);if(!bond.direct(1,'${v}'))return {no:bond.blocked()};let why='';for(let q=0;q<40;q++){__step(1);if(!bond.cur&&!why)why=JSON.stringify([q,jumpPhase,runJump,player.grounded,eliasActs.active,eliasActs.habit,landSq,interact.focus&&interact.focus.key,seatRise.t,bond.log[bond.log.length-1]])}const on=!!bond.cur,n=bond.log.length;${how[k]};let f=0;while(bond.cur&&f<30){__step(1);f++}const o={on,why,frames:f,cut:(bond.log[n]||{}).cut,ok:__b.settled()};keys['w']=false;keys[' ']=false;uiPanelOpen=false;robotStates[1].scripted=null;
          if('${k}'==='blackout'){__step(200);__pt.act;keys['w']=true;__step(60);keys['w']=false;__step(460)}__step(30);o.state=robotStates[1].state;return o})()`);
        check(k + ' cuts ' + v, r.on && r.cut && r.ok && r.frames < (k === 'jump' ? 30 : 12), r); } }
    if (want('save')) { console.log('SAVE AND LOAD');
      const r = await g.must(`(()=>{bond.cut('t');__b.aff(0,.62);bond.F[0].pat=2;bond.F[1].dragged=1;bond.gifts.length=0;bond.gifts.push(3,1,5);const s=JSON.parse(JSON.stringify(bond.save()));__b.aff(0,.1);bond.F[0].pat=0;bond.gifts.length=0;bond.load(s);__step(2);const m=scene.getObjectByName('bnd_pebbles'),e=[];for(let k=0;k<4;k++)e.push(+m.instanceMatrix.array[k*16].toFixed(2));const a=JSON.parse(JSON.stringify(bond.save()));
        for(const junk of [null,{},{v:1},{v:1,a:'x',f:[null],g:[99,'a',-3]},7])bond.load(junk);__step(5);return {same:JSON.stringify(s)===JSON.stringify(a),s,e,junkOK:robotMinds.M.every(m=>m.affinity>=0&&m.affinity<=1)&&bond.gifts.length<=12}})()`);
      check('round trip', r.same && r.e.slice(0, 3).every(x => x !== 0) && r.e[3] === 0 && r.junkOK, r); }
    if (want('cost')) { const r = await g.must(`(()=>{__b.ground();__b.put(0,1.3);__b.put(1,1.5,1);__b.put(2,2,-1);const t=__realNow();const o=[];for(let k=0;k<20000;k++){o.length=0;bond.candidates(o);bond.tick(1/600)}return (__realNow()-t)/20000})()`); check('cost under 0.3 ms a frame', r < 0.3, r.toFixed(4) + ' ms'); }
    if (want('play')) { console.log('TEN MINUTES OF FREE PLAY');
      for (const SEED of [777, 4242, 31337]) {
      await g.must(`(()=>{bond.cut('t');__b.ground();[0,1,2].forEach(i=>{__b.aff(i,.5);__b.put(i,5+i,i*1.5)});bond.log.length=0;let s=${SEED};const R=()=>(s=s*16807%2147483647)/2147483647;window.__W={R,t:0,mode:'stand',until:8,obj:0,held:[0,0,0],maxHeld:[0,0,0],real:0,took:0};1})()`);
      for (let c = 0; c < 20; c++) { await g.must(`(()=>{const W=__W;for(let k=0;k<900;k++){W.t+=1/30;if(W.t>W.until){if(W.mode==='stand'&&!(bond.offer)){W.mode='walk';W.until=W.t+2+W.R()*5;keys['w']=true;const back=Math.hypot(player.pos.x+6,player.pos.z-30)>22;const h=back?Math.atan2(-6-player.pos.x,30-player.pos.z):W.R()*6.28;player.heading=h;camYaw=h}else{W.mode='stand';keys['w']=false;W.until=W.t+6+W.R()*22}}
          if(bond.offer&&!bond.offer.took&&W.R()<.02&&interact.focus&&interact.focus.key==='bondoffer'){interact.focus.fire();W.took++}
          oxygen.percent=Math.max(oxygen.percent,80);__step(1);for(let i=0;i<3;i++){W.held[i]=robotMinds.M[i].held&&bond.waiting!==i?W.held[i]+1/30:0;W.maxHeld[i]=Math.max(W.maxHeld[i],W.held[i])}}return 1})()`); }
      const r = await g.must(`({log:bond.log,W:{t:__W.t,max:__W.maxHeld,took:__W.took},gifts:bond.gifts.length,a:robotMinds.M.map(m=>+m.affinity.toFixed(2)),cur:!!bond.cur})`);
      for (const e of r.log) console.log(`       ${String(Math.round(e.at)).padStart(5)} s  ${e.k.padEnd(8)} ${e.m.padEnd(10)} ${e.r.padEnd(15)} ${e.s} s${e.cut ? '  cut: ' + e.cut : ''}`);
      const kinds = {}; r.log.forEach(e => kinds[e.m] = (kinds[e.m] || 0) + 1); console.log('      ', JSON.stringify(kinds), JSON.stringify(r.W), 'gifts', r.gifts, 'affinity', r.a);
      check('6 to 16 moments', r.log.length >= 6 && r.log.length <= 16, r.log.length); check('at least 5 different ones', Object.keys(kinds).length >= 5); check('none over 12 s', r.log.every(e => e.s <= 12)); check('no robot held over 33 s', r.W.max.every(x => x < 33), r.W.max); } }
    if (want('outside')) { console.log('WAITING OUTSIDE');
      await g.must('bond.cut("t");__b.ground();enterWreckLevel();1'); await sleep(900); await g.must('__step(420);1'); const w = await g.must('({w:bond.waiting,l:level.id})');
      await g.must('exitWreckLevel();1'); await sleep(900); const r = await g.must(`(()=>{const n=bond.log.length;let busy=0;for(let k=0;k<450&&(bond.waiting>=0||bond.cur||k<30);k++)__step(1);return {log:bond.log.slice(n).map(e=>[e.m,e.r,e.s,e.cut]),blk:bond.blocked(),held:robotMinds.M.map(m=>m.held),l:level.id,w:bond.waiting,d:robotStates.map(r=>+Math.hypot(r.pos.x-player.pos.x,r.pos.z-player.pos.z).toFixed(1))}})()`);
      check('one waits by the hatch and wakes', w.l === 'wreck' && w.w >= 0 && r.log.some(e => e[0] === 'welcome' && !e[3]) && r.w < 0 && r.held.every(h => !h), { w, r }); }
    await done(g); }

  if (want('react')) { console.log('EVERY MOMENT THEY START'); const g = await open('rescued');
    const setup = `bond.cut('t');rescueSit.active=false;__b.ground();[0,1,2].forEach(i=>{__b.aff(i,.6);__b.put(i,2.6+i*.8,(i-1)*.9)});__step(2);`;
    const go = Object.assign({}, { cheer: 'bond.cheer()', landedP: 'bond.landed(0)', landedL: 'bond.landed(1)', greetM: 'bond.greet(2)', bye: 'bond.bye()' });
    for (const id of ['earth', 'edge', 'stone', 'farwave', 'compare', 'highfive', 'doze', 'quarrel', 'row', 'gift']) go[id] = `bond.IDEAS.find(d=>d.id==='${id}').go(${{ earth: '{i:0}', edge: '{}', stone: '{x:player.pos.x+2.7,z:player.pos.z+1}', farwave: '{i:2}', compare: '{a:0,b:1,x:-2,z:34}', highfive: '{a:1,b:2,x:-2,z:34}', doze: '{a:0,b:2,x:-2,z:34}', quarrel: '{a:0,b:2,x:-2,z:34}', row: '{x:-1,z:36}', gift: '{}' }[id]})`;
    for (const k in go) { const r = await g.must(`(()=>{${setup}const ok=${go[k]},n=bond.log.length;const t=__b.until(()=>!bond.cur,1100),e=bond.log[n]||{};__step(2);const a={ok,t:+t.toFixed(1),s:e.s,cut:e.cut,clean:__b.settled(),loose:scene.getObjectByName('bnd_pebble').visible};
        ${setup}const ok2=${go[k]};__step(45);keys['w']=true;const ap=bond.cur&&bond.cur.apart;if(ap){keys['w']=false;const q=robotStates[bond.cur.robots[0]].pos;for(let k=0;k<700&&bond.cur&&!bond.cur.acting;k++)__step(1);__pt.place(q.x+.8,q.z+.3,0);keys['w']=true}__b.until(()=>!bond.cur,200);keys['w']=false;a.walk=(bond.log[bond.log.length-1]||{}).cut||'ended';__step(2);a.clean2=__b.settled();return a})()`);
      check(k, r.ok && !r.cut && r.s > 0.5 && r.s <= 11.6 && r.clean && !(r.loose && k !== 'stone') && r.clean2 && (!/compare|highfive|doze|quarrel|row/.test(k) || r.walk === 'moved'), r); }
    const r = await g.must(`(()=>{${setup}rescueSit.active=true;seatAtTanks();refill.connected=true;__b.put(1,4,.6);__step(2);const ok=bond.sitBy(),n=bond.log.length;const t=__b.until(()=>!bond.cur,1100),e=bond.log[n]||{};return {ok,t,s:e.s,cut:e.cut,clean:__b.settled()}})()`); check('sitby', r.ok && !r.cut && r.s > 3, r);
    const lin = await g.must(`(()=>{const o=[];for(let i=0;i<3;i++){${setup}__step(200);__b.away(i);__b.put(i,1.4);let n=0;for(let k=0;k<180;k++){__step(1);const f=__b.focus();if(f&&f[0]==='bond'+i)n++}o.push(n)}return o})()`); check('the verb stays up while he stands there (of 180 frames)', lin.every(n => n > 120), lin);
    await done(g); }
  if (want('memory')) { console.log('A REAL MEMORY'); const g = await open('rescued');
    const r = await g.must(`(()=>{__b.ground();__b.away(1);__b.put(1,1.3);__step(2);const s=bond.direct(1,'pat');__step(30);shackletonMemory.fire('M05_ARGUMENT');__step(2);const n=bond.log.length;const o={s,cut:bond.log[n-1]&&bond.log[n-1].cut,ok:__b.settled()};__b.put(1,1.3);__step(600);o.during=bond.log.length-n;o.act=shackletonMemory.isActive();return o})()`);
    check('cut, and nothing while it plays', r.s && r.cut === 'memory' && r.ok && r.during === 0 && r.act, r); await done(g); }
  if (want('thanks')) { console.log("P-03'S THANK-YOU");
    for (const take of [true, false, 'walk']) { const g = await open(); await L.rescueP03(g);
      const r = await g.must(`(()=>{const s=robotStates[0].pos;__b.away(0);__pt.place(s.x+9,s.z+2,1);oxygen.percent=50;__step(1);const t0=bond.T;let off=null,walked=0;for(let k=0;k<30*75;k++){oxygen.percent=50;if(${take === 'walk'}&&bond.offer&&!walked){walked=1;keys['w']=true}if(walked&&++walked>60)keys['w']=false;__step(1);if(bond.offer&&off&&!off.f)off.f=__b.focus();if(bond.offer&&!off){off={at:+(bond.T-t0).toFixed(1),f:null,d:+Math.hypot(s.x-player.pos.x,s.z-player.pos.z).toFixed(2)}}if(bond.offer&&${take === true}&&interact.focus&&interact.focus.key==='bondoffer')interact.focus.fire();}
        return {off,log:bond.log.filter(e=>e.m==='thankyou').map(e=>[e.at,e.s,e.cut]),F:bond.F[0],a:+robotMinds.M[0].affinity.toFixed(2)}})()`);
      check(String(take === true ? 'taken' : take ? 'he walks off: tried again' : 'left hanging'), r.off && r.off.f && r.off.f[0] === 'bondoffer' && (take === 'walk' ? r.log.length === 2 : r.log.length === 1 && !r.log[0][2] && r.F.thanked === 1), r); await done(g); } }

  if (want('prompts')) { console.log('REAL PROMPTS WIN, along the demo route');
    for (const cp of ['rescued', 'stabilised', 'brace', 'flyer', 'ice']) { const g = await open(cp);
      const r = await g.must(`(()=>{__b.ground();const real=[],seen=new Set();player.grounded=true;for(const c of _gatherCandidates()){if(/^(ask|bond)/.test(String(c.key)))continue;const l=typeof c.label==='function'?c.label():c.label;const id=l+Math.round(c.x)+','+Math.round(c.z);if(seen.has(id))continue;seen.add(id);real.push({x:c.x,z:c.z,r:c.r,l,info:!!c.info,key:c.key})}
        const out=[];for(const c of real){if(Math.abs(c.x-WL_ORIGIN.x)<300)continue;for(const ang of [0,2,4]){const d=Math.min(c.r*.8,1.7),x=c.x+Math.sin(ang)*d,z=c.z+Math.cos(ang)*d;__pt.place(x,z,Math.atan2(c.x-x,c.z-z));if(level.id!=='crater')continue;bond.cut('t');oxygen.percent=60;
            // the robot stands nearer to him than the thing does, squarely in front
            for(let k=0;k<3;k++)__b.put(k,k===0?.95:1.3,k*.5);const all=_gatherCandidates(),ours=all.filter(q=>/^bond(?!mute)/.test(String(q.key))).length;const useful=all.some(q=>(!q.info||q.key===flyer)&&!/^(ask|bond)/.test(String(q.key))&&Math.hypot(q.x-player.pos.x,q.z-player.pos.z)<q.r);
            out.push([c.l,ang,ours,useful])}}return out})()`);
      const f = r.filter(x => x[3] && x[2]); const names = [...new Set(r.map(x => x[0]))]; check(cp + ': ' + r.length + ' spots', !f.length && r.length > 3, f.length ? f : names.join(' · ')); await done(g); } }

  check('no page errors or warnings from the parts', !errs.length, errs.slice(0, 6)); console.log(bad ? bad + ' FAILED' : 'ALL OK'); return { bad, errs };
});
