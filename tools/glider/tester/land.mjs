// check 4: every site can be landed at, +25% once, next launch from there
import { open } from './h.mjs'; import { Rows, TMP, label } from './rows.mjs';
const R = new Rows(TMP + 'land.json'), h = await open(process.argv[2]), pg = h.pg, S = await pg.evaluate(() => T.sites());
const C = ['4 land from 500 m', '4 hop: +25% once', '4 panel text', '4 next launch from there', '4 same site: no bonus'];
for (const s of S) for (const c of C) R.plan(c, label(s)); R.plan('0 console errors, landing', 'all');
for (const s of S) {
  const L = label(s), mates = S.filter(q => q.map === s.map && q.k !== s.k), from = mates.length ? mates[mates.length - 1] : { k: null, id: 'the air' }; let o = null; const tries = [];
  try {
    // really leave site A first, then turn up on B's approach
    await pg.evaluate((m, a) => { T.start(m, a); if (T.launch) { T.key('Space'); T.frames(7200, () => !T.launch); } T.frames(60); }, s.map, from.k);
    for (const [sl, rev] of [[0.14, 0], [0.11, 0], [0.18, 0], [0.09, 0], [0.14, 1], [0.1, 1]]) { o = await pg.evaluate((a, k, sl, rev) => { T.ev('launchK = ' + JSON.stringify(a)); return T.land(k, sl, rev); }, from.k, s.k, sl, !!rev); tries.push(o); if (o.landed) break; }
  } catch (e) { R.set(C[0], L, false, 'check threw: ' + e.message.slice(0, 200)); continue; }
  const say = q => `${q.rev ? 'from the far end' : 'normal approach'} 1:${(1 / q.slope).toFixed(0)}: ${q.end.log} ${q.end.u} m along, ${q.end.agl} m up, path clears ground by ${q.pathClear} m at ${q.clearAt} m out`;
  const failed = tries.filter(q => !q.landed);
  R.set(C[0], L, o.landed && !o.rev, o.landed ? `${o.rev ? 'ONLY from the far end; ' : ''}1:${(1 / o.slope).toFixed(0)}, ${o.grade}, touched ${o.touch ? o.touch.u + o.touch.len / 2 : '?'} m in of ${o.touch ? o.touch.len : '?'}` + (failed.length ? `; ${failed.length} other slope(s) failed: ` + say(failed[0]) : '') : tries.slice(0, 4).map(say).join(' || '));
  if (!o.landed) { for (const c of C.slice(1)) R.set(c, L, null, 'no landing to judge'); continue; }
  const base = { BUTTER: 0.1, SMOOTH: 0.06, FIRM: 0.03 }[o.grade];
  R.set(C[1], L, o.hop && Math.abs(o.pct - base - 0.25) < 0.006 && Math.abs(o.ratio - 1 - base - 0.25) < 0.006, `from ${from.id}: ${o.grade} ${base * 100}% + hop, score x${o.ratio}` + (o.hop ? '' : ', hop NOT counted'));
  const p = o.panel || {}, pb = []; if (!o.panel || !p.on) pb.push('panel not shown'); else { if (!/LANDED/.test(p.title)) pb.push('title ' + p.title); if (!p.sub.includes(o.grade) || !p.sub.includes('+' + Math.round((base + 0.25) * 100) + '%')) pb.push('grade or % missing'); if (!/REACHED/.test(p.sub)) pb.push('no REACHED'); if (!/next launch from here/.test(p.best)) pb.push('no "next launch from here"'); }
  R.set(C[2], L, !pb.length, pb.join('; ') + ` "${p.title} / ${p.sub} / ${p.best}"`);
  await R.run(C[3], L, async () => { const q = await pg.evaluate(() => { const k = T.ev('launchK'); T.key('KeyR'); T.frames(3); const l = T.launchState(), u = T.ui(); T.key('Space'); const n = T.frames(7200, () => !T.launch); return { k, l, btn: u.btnOn, rel: !T.launch, n }; }); const b = []; if (q.k !== s.k) b.push('launchK is ' + q.k); if (!q.l || q.l.k !== s.k || q.l.phase !== 'ready') b.push('restart gave ' + JSON.stringify(q.l)); if (!q.btn) b.push('no button'); if (!q.rel) b.push('did not launch'); return [b, 'launchK ' + q.k + ', launches again']; });
  await R.run(C[4], L, async () => { const q = await pg.evaluate((k, sl, rev) => T.land(k, sl, rev), s.k, o.slope, o.rev); if (!q.landed) return [['second landing failed: ' + say(q)]]; const b = []; if (q.hop || q.pct > 0.11 || q.ratio > 1.11) b.push(`paid again: x${q.ratio}`); if (/REACHED|next launch/.test(q.panel.sub + q.panel.best)) b.push('panel claims a hop'); return [b, `x${q.ratio}`]; });
}
R.set('0 console errors, landing', 'all', !h.errors.length, h.errors.slice(0, 3).join(' | ') || 'none'); R.save(true); await h.close();
