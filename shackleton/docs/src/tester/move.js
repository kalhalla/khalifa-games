// CLIMB, WALK, ICE: the boulder scripts, run in one page. Each result is saved on its own, so one failure doesn't hide the others.
const L = require('./lib.js'), B = '/home/claude/khalifa-games/shackleton/docs/harness/boulders/';
L.run('move', async (b, port) => {
  const g = await L.openPage(b, port, { w: 300, h: 200 }), R = {}; await L.begin(g, true);
  const one = async (k, src) => { const t = Date.now(), r = await g.ev(src); R[k] = r && r.__err ? { err: r.__err } : { r, secs: (Date.now() - t) / 1000 }; console.log(' ', k, r && r.__err ? 'ERR ' + r.__err : R[k].secs + ' s'); };
  await one('climb', L.fs.readFileSync(B + 'climb_hops.js', 'utf8'));
  await one('ice', L.fs.readFileSync(B + 'ice_reach.js', 'utf8'));
  await one('walk', L.fs.readFileSync(__dirname + '/walk_page.js', 'utf8'));
  R.errors = g.log.errors; return R;
});
