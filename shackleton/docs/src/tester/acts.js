// ACTS: every gesture and mood in the contract (BRIEF2.md), on each robot.
const L = require('./lib.js');
L.run('acts', async (b, port) => {
  const g = await L.openPage(b, port, { w: 240, h: 200, query: '&nominds' }), R = { sections: {} }; await L.begin(g); await g.must(L.CAM); await g.must(L.fs.readFileSync(__dirname + '/acts_page.js', 'utf8'));
  const sec = async (k, src) => { const t = Date.now(), r = await g.ev(src); R.sections[k] = r; console.log(' ', k, r && r.__err ? 'ERR ' + r.__err : ((Date.now() - t) / 1000).toFixed(1) + ' s'); };
  await sec('control', '__A.control()'); if (R.sections.control.__err) throw new Error(R.sections.control.__err);
  await sec('anchors', '__A.anchors()'); await sec('elias', "__A.all('E')"); await sec('robots', "__A.all('R')"); await sec('pairs', '__A.pairs()'); await sec('moods', '__A.moods()');
  await sec('cut_walking', "__A.cuts('walking')"); await sec('cut_memory', "__A.cuts('memory')"); await sec('cut_blackout', "__A.cuts('blackout')");
  R.errors = [...new Set(g.log.errors)]; R.warnings = [...new Set(g.log.warnings)].filter(w => /\[(elias|acts|bond|minds)\]/.test(w)); return R;
});
