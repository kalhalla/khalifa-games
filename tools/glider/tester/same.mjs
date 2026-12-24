// check 5: Flight School, daily and air start are the live game. The live numbers are cached by the live file's hash.
import { open } from './h.mjs'; import { Rows, TMP } from './rows.mjs'; import fs from 'fs'; import crypto from 'crypto'; import { execSync } from 'child_process';
const root = process.argv[2], liveF = '/home/claude/work/L/live.html', R = new Rows(TMP + 'same.json');
const DATES = ['2026-12-24', '2026-12-25', '2027-02-03'];
const C = ['5 gameplay.json vs live', '5 Flight School', ...DATES.map(d => '5 daily ' + d), '5 air start alpine', '5 air start coastal', '0 console errors, unchanged modes']; for (const c of C) R.plan(c, 'all');
async function measure(root) {
  const h = await open(root, { W: 480, H: 270 }), pg = h.pg, o = { modes: {} };
  await pg.evaluate(() => { window.g = { THREE: T.ev('THREE'), startGame: (a, b, c, d) => T.ev('startGame')(a, b, c, d), run: n => T.frames(n), physicsStep: d => T.ev('physicsStep')(d), launchKey: () => T.ev('launchKey()'), get launch() { return T.launch; }, get world() { return T.ev('world'); }, get air() { return T.ev('air'); }, get strips() { return T.ev('strips'); }, get pos() { return T.ev('pos'); }, get score() { return T.ev('score'); }, get dead() { return T.ev('dead'); }, get landed() { return T.ev('landed'); }, keys: T.ev('keys'), place: T.place, ev: T.ev }; });
  o.gp = []; for (const [js] of JSON.parse(fs.readFileSync('/home/claude/work/tools/gameplay.json'))) o.gp.push(await pg.evaluate(js));
  const mode = (kind, arg) => pg.evaluate((kind, arg) => {
    const RD = Date; if (kind === 'daily') { const t = RD.parse(arg + 'T12:00:00Z'); window.Date = class extends RD { constructor(...a) { a.length ? super(...a) : super(t); } static now() { return RD.now(); } }; T.ev("Date = window.Date"); }
    if (kind === 'daily') T.ev('startDaily()'); else if (kind === 'school') T.ev('startGame')('alpine', false, true); else T.ev('startGame')(arg);
    const P = T.ev('pos'), V = T.ev('vel'), f = v => +v.toFixed(3), r = { map: T.ev('mapId'), seed: T.ev('seed'), start: [P.x, P.y, P.z, V.x, V.y, V.z].map(f) };
    T.frames(2); Object.assign(r, T.probe()); r.fly = []; T.frames(1200, () => { if (T.TR.steps % 120 === 0) r.fly.push([f(P.x), f(P.y), f(P.z)].join(' ')); return T.ev('dead'); }); r.dead = T.ev('dead'); r.score = f(T.ev('score'));
    r.text = document.getElementById('objective').textContent; r.shown = T.vis('objective'); r.btn = T.vis('btnLaunch'); r.launch = !!T.launch; let n = 0; T.ev('strips').group.traverse(() => n++); r.stripObjects = n;
    r.siteK = T.sites().filter(s => s.kind === 'place').some(s => { try { return !!T.ev('strips').field(s.k); } catch (e) { return false; } });
    // and turn right, then land wherever: hands on the stick must feel the same
    T.key('KeyR'); T.ev('keys').KeyD = true; T.frames(240); T.ev('keys').KeyD = false; r.turn = [P.x, P.y, P.z].map(f).join(' '); window.Date = RD; if (kind === 'daily') T.ev('Date = window.Date'); return r;
  }, kind, arg);
  o.modes.school = await mode('school'); for (const d of DATES) o.modes[d] = await mode('daily', d); o.modes.alpine = await mode('air', 'alpine'); o.modes.coastal = await mode('air', 'coastal');
  o.errors = h.errors.slice(); await h.close(); return o;
}
const src = fs.readFileSync(new URL('./page.js', import.meta.url)) + fs.readFileSync(new URL(import.meta.url)) + fs.readFileSync(liveF), id = crypto.createHash('md5').update(src).digest('hex').slice(0, 10), cf = new URL(`./cache/same-${id}.json`, import.meta.url).pathname;
let live; if (fs.existsSync(cf)) live = JSON.parse(fs.readFileSync(cf)); else { const d = new URL('./cache/live', import.meta.url).pathname; execSync(`mkdir -p ${d} && cp ${liveF} ${d}/index.html && cp /home/claude/work/game/three.module.min.js ${d}/`); live = await measure(d); fs.writeFileSync(cf, JSON.stringify(live)); }
const now = await measure(root);
await R.run(C[0], 'all', async () => {
  // the brief's reference file is the authority; only free-flight terrain and lift hashes may differ
  const base = fs.readFileSync(new URL('./cache/gp-base.txt', import.meta.url), 'utf8').trim().split('\n').map(l => JSON.parse(l.replace(/^\[eval\] /, ''))), b = [];
  now.gp[0].forEach((q, i) => { const w = base[0][i], n = i === 3 ? 'school' : q.id; for (const f of i === 3 ? ['terrain', 'lift', 'strip'] : ['strip']) if (q[f] !== w[f]) b.push(`${n} ${f} ${q[f]}, was ${w[f]}`); });
  now.gp[1].forEach((q, i) => { if (JSON.stringify(q) !== JSON.stringify(base[1][i])) b.push(`flight ${i + 1} (${q[0]}) ends at ${q.slice(1, 4)}, was ${base[1][i].slice(1, 4)}`); });
  for (const i of [2, 3]) if (JSON.stringify(now.gp[i]) !== JSON.stringify(base[i])) b.push(`${i === 2 ? 'winch' : 'landings'} ${JSON.stringify(now.gp[i])}, was ${JSON.stringify(base[i])}`);
  return [b, 'only free-flight terrain/lift hashes may differ']; });
const cmp = (c, k, terrain, sites) => R.run(c, 'all', async () => { const a = now.modes[k], l = live.modes[k], b = [];
  for (const f of ['map', 'seed', 'start', ...(terrain ? ['terrain', 'lift', 'strip', 'stripObjects', 'text', 'shown', 'score'] : []), 'fly', 'turn', 'dead']) if (JSON.stringify(a[f]) !== JSON.stringify(l[f])) { let d = `${a[f]} , live ${l[f]}`; if (f === 'fly') { const i = a.fly.findIndex((q, i) => q !== l.fly[i]); d = `differs from ${2 * i} s on: ${a.fly[i]}, live ${l.fly[i]}`; } b.push(`${f}: ${d}`.slice(0, 170)); }
  if (a.btn || a.launch) b.push('launch button or launch state present'); if (!sites && a.siteK) b.push('launch sites exist in this world'); return [b, `${a.map} seed ${a.seed}, 20 s flight and a turn identical`]; });
await cmp(C[1], 'school', true); for (const d of DATES) await cmp('5 daily ' + d, d, true); await cmp('5 air start alpine', 'alpine', false, true); await cmp('5 air start coastal', 'coastal', false, true);
R.set('0 console errors, unchanged modes', 'all', !now.errors.length, now.errors.slice(0, 3).join(' | ') || 'none'); R.save(true);
