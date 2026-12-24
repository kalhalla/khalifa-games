// BOND: what it is like to live with them for ten minutes; whether affection ever gets in the way; whether it is remembered.
const L = require('./lib.js');
const PAGE = L.fs.readFileSync(__dirname + '/bond_page.js', 'utf8'), KEY = 'shackleton.save.v1';
L.run('bond', async (b, port) => {
  const R = {}, open = async storage => { const g = await L.openPage(b, port, { w: 240, h: 200, storage }); if (!storage) await L.begin(g); else { await L.sleep(2000); await g.p.keyboard.press('Enter'); let ok = false; for (let k = 0; k < 20 && !ok; k++) { await g.must('__step(60);1'); await L.sleep(150); ok = await g.must("shackletonPlaytest.events().some(e=>e.name==='resumed')"); } if (!ok) throw new Error('Continue did not restore the save'); await g.must('__step(60);1'); await L.stand(g); } await g.must(PAGE); return g; };
  let g = await open(); const errs = [], done = q => { errs.push(...q.log.errors, ...q.log.warnings.filter(w => /\[(elias|acts|bond|minds)\]/.test(w))); return q.p.close(); };
  R.before = await g.must('__B.friend()');
  const chunk = async (n, x, z, r, secs) => { for (let k = 0; k < secs; k += 20) { await g.must(`__B.go('${n}',${x},${z},${r},20,${k === 0})`); await L.sleep(120); } };
  await chunk('station', 'refillPanel.position.x-3', 'refillPanel.position.z+5', 7, 200); await chunk('near the wreck', 20, 11, 7, 200); await chunk('standing still', -6, 30, 0, 200);
  R.play = await g.must('__B.result()'); console.log('  free play done');
  // next checkpoint, then a new page and Continue
  await g.must('wreckInterior.solved=true;__step(40);1'); await L.sleep(1800); await g.must('__step(40);1'); const raw = await g.p.evaluate(k => localStorage.getItem(k), KEY), save = JSON.parse(raw || 'null'); const now = await g.must('__B.friend()'); await done(g);
  R.save = { cp: save && save.cp, inSave: save ? save.bond : null, atSave: now }; if (save) { g = await open({ [KEY]: raw }); R.save.after = await g.must('__B.friend()'); await done(g); } console.log('  save and Continue done');
  R.route = []; g = await L.openPage(b, port, { w: 240, h: 200 }); await L.begin(g, true); await L.stand(g); await g.must(PAGE); R.route.push(await g.ev("__B.route('start')")); await done(g);
  for (const cp of ['rescued', 'brace', 'flyer', 'ice']) { g = await open({ [KEY]: JSON.stringify({ v: 1, cp, build: 'test', ts: new Date().toISOString(), session: 'test', bond: save && save.bond }) }); R.route.push(await g.ev(`__B.route('${cp}')`)); await done(g); }
  R.errors = [...new Set(errs)]; return R;
});
