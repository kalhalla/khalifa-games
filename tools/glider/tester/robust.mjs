// checks 3 and 7: letting go early, mashing, restart / pause / menu / map switch in every phase, floating origin
import { open } from './h.mjs'; import { Rows, TMP, label } from './rows.mjs'; import fs from 'fs';
const R = new Rows(TMP + 'robust.json'), h = await open(process.argv[2]), pg = h.pg, S = await pg.evaluate(() => T.sites());
let D = {}; try { D = JSON.parse(fs.readFileSync(TMP + 'flight-data.json')).data; } catch (e) {}
const C = ['3 early release', '3 press repeatedly', '3 restart in each phase', '3 pause in each phase', '3 menu in each phase', '3 map switch mid-launch', '7 origin moves mid-launch'];
for (const s of S) for (const c of C) R.plan(c, label(s));
for (const c of ['7 airfield 4+ (past 10 km)', '7 long flight past 10 km', '3 visuals keep time at 30 and 144 Hz', '0 console errors, handling']) R.plan(c, 'all');
await pg.evaluate(() => T.ev('startAudio()'));
await pg.evaluate(() => { T.start('coastal', null); T.noteBase(); });
for (const s of [...S].sort((a, b) => a.map < b.map ? -1 : 1)) {
  const L = label(s); let d = D[L];
  if (!d || !d.released) d = await pg.evaluate((m, k) => T.checkLaunch(m, k), s.map, s.k);
  if (!d.released) { for (const c of C) R.set(c, L, null, 'launch never completes, see check 2'); continue; }
  const N = d.steps, ph = d.phases.map((p, i) => Math.round((p[1] + (d.phases[i + 1] ? d.phases[i + 1][1] : N)) / 2)), at = [0, ...ph];   // ready, then the middle of every phase
  await R.run('3 early release', L, async () => { const b = [], t = []; let acted = 0;
    for (const f of [0.08, 0.25, 0.45, 0.65, 0.9]) { const o = await pg.evaluate((m, k, n) => T.checkEarly(m, k, n), s.map, s.k, Math.max(2, Math.round(N * f)));
      if (o.gone) continue; acted += o.let_go ? 1 : 0; t.push(`${o.ph} ${o.h} m: ${o.let_go ? 'lets go, ' : 'ignored, '}${o.end}`); if (o.nan) b.push('NaN'); if (o.dead) b.push(`${o.let_go ? 'released' : 'pressed'} at ${o.h} m (${o.ph}), crashed ${o.t} s later`); }
    return [b, t.join(' | ')]; });
  await R.run('3 press repeatedly', L, async () => { const o = await pg.evaluate((m, k, n) => T.checkMash(m, k, n), s.map, s.k, N), b = []; if (o.nan) b.push('NaN'); if (o.left) b.push('launch never ended'); if (o.dead) b.push('crashed'); return [b, `ends ${o.agl} m up`]; });
  for (const [c, fn] of [['3 restart in each phase', 'checkRestart'], ['3 pause in each phase', 'checkPause'], ['3 menu in each phase', 'checkMenu']])
    await R.run(c, L, async () => { const b = [], t = []; for (const n of [...at, N + 30]) { const o = await pg.evaluate((f, m, k, n) => T[f](m, k, n), fn, s.map, s.k, n); t.push(o.ph); for (const q of [...o.bad, ...(o.inM || [])]) b.push(o.ph + ': ' + q); } return [[...new Set(b)], t.join(', ')]; });
  await R.run('3 map switch mid-launch', L, async () => { const o = await pg.evaluate((m, k, n, t) => T.checkSwitch(m, k, n, t), s.map, s.k, Math.round(N / 2), s.map === 'coastal' ? 'alpine' : 'coastal'); return [o.bad, 'from ' + o.ph]; });
  await R.run('7 origin moves mid-launch', L, async () => { const b = [], t = []; for (const f of [0.02, 0.5, 0.9]) { const o = await pg.evaluate((m, k, n) => T.checkRebase(m, k, n), s.map, s.k, Math.max(1, Math.round(N * f)));
      if (o.note || !o.shifted) { t.push('no shift at ' + f + (o.note ? ' (' + o.note + ')' : '')); continue; } t.push('ok at ' + f + ', ' + o.compared + ' objects'); if (Math.abs(o.dSteps) > (s.method === 'tow' ? 120 : 1)) b.push(`release ${o.dSteps} steps off`); if (o.jump > 0.5) b.push(`position jumped ${o.jump} m after a shift at ${f}`); if (o.dEnd > 0.05) (s.method === 'tow' && Math.abs(o.dY) < 15 ? t : b).push(`${s.method === 'tow' ? 'tug chose another way, ' : ''}release point ${o.dEnd} m off after a shift at ${f}`); for (const q of o.left) b.push(`left behind at ${f}: ${q}`); }
    return [[...new Set(b)], t.join(', ')]; });
  if (R.find('7 origin moves mid-launch', L).status === 'PASS' && !/ok at/.test(R.find('7 origin moves mid-launch', L).note)) R.set('7 origin moves mid-launch', L, null, 'too near the origin to shift it here; airfield 4+ covers it');
}
if (S.some(s => s.map === 'highland')) await R.run('7 airfield 4+ (past 10 km)', 'all', async () => {
  const b = [], t = [];
  const far = await pg.evaluate(() => { T.start('highland', null); let k = 4; while (T.ev('strips').field(k).z < 10050 && k < 20) k++; return k; }); for (const k of [4, far]) { const o = await pg.evaluate(k => { T.ev('startGame')('highland', false, false, k); const z0 = T.ev('pos').z; T.frames(3); const off = T.siteObjectFollows(); const m = T.launch && T.launch.method, r = { z0, off, m, on: (T.ev('strips').query(T.ev('pos').x, T.ev('pos').z) || {}).k }; T.frames(30); T.key('Space'); T.TR.worst = 0; r.n = T.frames(7200, () => !T.launch); r.rel = !T.launch; r.worst = T.TR.worst; r.agl = T.ev('pos').y - T.grd(T.ev('pos').x, T.ev('pos').z); T.frames(600); r.dead = T.ev('dead'); return r; }, k);
    t.push(`${k}: starts ${Math.round(o.z0)} m out, ${o.m}, released at ${Math.round(o.agl)} m`); if (o.on !== k) b.push(`airfield ${k}: glider not on its strip (${o.on})`); if (!o.rel) b.push(`airfield ${k}: never released`); if (o.dead) b.push(`airfield ${k}: crashed`); if (o.worst > 0.5) b.push(`airfield ${k}: jump ${o.worst.toFixed(1)} m`); if (o.off > 1) b.push(`airfield ${k}: launch.site left ${o.off} m behind the real strip by the origin shift (framework)`); }
  return [b, t.join('; ')]; });
await R.run('7 long flight past 10 km', 'all', async () => { const b = [], t = [];
  for (const m of [...new Set(S.map(s => s.map))]) { const o = await pg.evaluate(m => { T.start(m, null); const P = T.ev('pos'), W = T.ev('world'); T.place(W.riverCenter(9900), 420, 9900, 0, 45); let j = 0, zp = P.z, shifts = 0; T.TR.worst = 0; T.frames(900, () => { if (P.z < zp - 200) shifts++; zp = P.z; if (P.y < 200) P.y = 300; return T.ev('dead'); }); const s = T.sites().find(q => q.map === m), f = T.ev('strips').field(s.k); const g = f && Math.abs(T.ev('world').height(f.x, f.z) - f.h); T.ev('launchK = ' + JSON.stringify(s.k)); T.key('KeyR'); T.frames(3); const at = T.launchState(); return { shifts, dead: T.ev('dead'), g, at, h: P.y - T.grd(P.x, P.z) }; }, m);
    t.push(`${m} ${o.shifts} shift`); if (!o.shifts) b.push(m + ': origin never moved'); if (o.dead) b.push(m + ': crashed'); if (o.g > 1) b.push(`${m}: site ground ${o.g.toFixed(1)} m out after the shift`); if (!o.at || Math.abs(o.h - 0.6) > 3.5) b.push(m + ': cannot launch from the first site after the shift'); }
  return [b, t.join(', ')]; });
await R.run('3 visuals keep time at 30 and 144 Hz', 'all', async () => { const s = S[0], o = []; for (const hz of [30, 60, 144]) o.push([hz, await pg.evaluate((m, k, hz) => T.checkRate(m, k, hz), s.map, s.k, hz)]); return [o.filter(q => Math.abs(q[1] - 1) > 0.1).map(q => `launcher tick runs x${q[1]} speed on a ${q[0]} Hz screen (framework)`), o.map(q => q[0] + ' Hz x' + q[1]).join(', ')]; });
R.set('0 console errors, handling', 'all', !h.errors.length, h.errors.slice(0, 3).join(' | ') || 'none'); R.save(true); await h.close();
