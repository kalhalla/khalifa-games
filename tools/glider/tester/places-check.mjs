// numeric check of every launch site against the exact ground.   node check.mjs
import fs from 'fs'; import { ground, legacy, rings, judge, dist } from './lab.mjs';
const PL = new Function(fs.readFileSync('/home/claude/work/places/places.js', 'utf8').replace(/function placeGround[\s\S]*$/, '') + 'return PLACES;')();
const cache = {}; const gen = m => cache[m] = cache[m] || ground(m);
export const sitesOf = m => PL[m].map(p => p.k === undefined ? { ...p } : { ...gen(m).hgen.airfield(p.k), ...p, wid: 46, len: 380, apron: 24 });
if (process.argv[1].endsWith('check.mjs')) {
  let bad = 0; const no = (p, t) => { bad++; console.log('  ✗', p.id, t); };
  for (const m of ['alpine', 'coastal', 'highland']) {
    const G = gen(m), S = sitesOf(m), L = legacy(m, G), Q = rings(G); let prev = null;
    console.log(`\n${m}\nid           method    x     z     h   hdg  len | mean|dh| cut fill dry | app  dep side | drop 200/400/800 | next`);
    for (const p of S) {
      const H = p.k === undefined ? undefined : G.height, j = judge(G, p, H), gap = prev ? Math.hypot(p.x - prev.x, p.z - prev.z) : Math.hypot(p.x, p.z);
      console.log(p.id.padEnd(12), p.method.padEnd(8), [p.x, p.z].map(v => String(Math.round(v)).padStart(5)).join(' '), p.h.toFixed(0).padStart(4), (p.heading * 57.3).toFixed(0).padStart(4) + '°', p.len, '|', [j.earth, j.cut, j.fill].map(v => v.toFixed(1).padStart(5)).join(' '), ((1 - j.wet) * 100).toFixed(0) + '%', '|', [j.app, j.dep, j.side].map(v => v.toFixed(1)).join('  '), '|', j.drop.map(v => v.toFixed(0)).join('/'), '|', (gap / 1000).toFixed(2) + ' km');
      if (p.name.length > 22 || p.blurb.length > 45) no(p, 'text too long'); if (p.h < 2.5) no(p, 'too low');
      if (j.app < 0) no(p, 'approach blocked ' + j.app.toFixed(1)); if (j.dep < 0) no(p, 'departure blocked ' + j.dep.toFixed(1));
      if (p.method === 'catapult' && j.drop[2] < 25) no(p, 'no drop'); if (p.method === 'tow' && p.len < 260) no(p, 'short');
      if (p.k === undefined) {
        for (const l of L) if (l.k === undefined ? Math.hypot(l.x - p.x, l.z - p.z) < l.len / 2 + p.len / 2 + 110 : Math.hypot(l.x - p.x, l.z - p.z) < 700) no(p, 'near strip at ' + (l.x | 0) + ',' + (l.z | 0));
        for (const r of Q) if (dist(p, r.x, r.z) < 60) no(p, `moves ring at ${r.x | 0},${r.z | 0}`);
        for (let z = 0; z <= 1800; z += 10) if (dist(p, G.riverCenter(z), z) < 60) { no(p, 'pad on the river line'); break; }
      }
      prev = p;
    }
  }
  console.log(bad ? `\n${bad} problems` : '\nall sites pass'); process.exit(bad ? 1 : 0);
}
