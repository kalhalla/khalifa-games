// checks 1, 2, 9 (desktop flight + contact-sheet shots)
import { open } from './h.mjs'; import { Rows, TMP, label } from './rows.mjs'; import fs from 'fs';
const R = new Rows(TMP + 'flight.json'), h = await open(process.argv[2]), pg = h.pg, sum = {};
const S = await pg.evaluate(() => T.sites());
if (!S.length) R.set('0 build has sites', 'all', false, 'PLACES is empty'); else R.set('0 build has sites', 'all', true, S.length + ' sites: ' + S.map(s => s.id + '=' + s.method).join(' '));
for (const s of S) for (const c of ['1 start', '1 strip ground', '2 launch', '2 path clear', '2 handover', '2 repeatable', s.method === 'catapult' ? '2 25 s hands-off (catapult)' : '2 25 s hands-off', ...(s.method === 'tow' ? ['2 tug above ground'] : []), '9 shots']) R.plan(c, label(s));
R.plan('0 console errors, flight', 'all');
await pg.evaluate(() => T.ev('startAudio()'));
const order = [...S].sort((a, b) => a.map < b.map ? -1 : 1);
for (const s of order) {
  const L = label(s);
  await R.run('1 start', L, async () => {
    const o = await pg.evaluate((m, k) => T.checkStart(m, k), s.map, s.k), b = [];
    if (!o.launch) return [['no launch armed at this site']];
    if (o.launch.method !== s.method) b.push('method ' + o.launch.method + ', PLACES says ' + s.method);
    if (o.launch.phase !== 'ready') b.push('phase ' + o.launch.phase);
    if (Math.abs(o.rest) > 1) b.push(`glider ${o.rest} m from its rest height`);
    if (o.h < -0.05) b.push(`belly ${-o.h} m under ground`); if (o.h > 3.5) b.push(`floating ${o.h} m up`);
    if (o.ext < 0.02) b.push(`a wingtip or the nose is ${-o.ext} m in the ground`);
    if (o.trees.length) b.push('wing in ' + o.trees.join(',')); const m = o.mesh.filter(q => q === 'site' || q === 'loose'); if (m.length) b.push('wing through scenery: ' + o.names.join(' | '));
    if (Math.abs(o.head) > 0.05) b.push('not pointing down the strip'); if (o.drift > 0) b.push('moving while ready'); if (!o.onStrip) b.push('not standing on the strip');
    if (!o.ui.btnOn || o.ui.btn !== 'LAUNCH') b.push('button: ' + (o.ui.btnOn ? o.ui.btn : 'hidden')); if (!o.ui.bannerOn || !/SPACE/i.test(o.ui.banner)) b.push(`desktop banner "${o.ui.banner}"`); if (/\btap\b/i.test(o.ui.banner)) b.push('says tap on desktop');
    if (o.ovBtn.length) b.push('button overlaps ' + o.ovBtn); if (o.ovBan.length) b.push('banner overlaps ' + o.ovBan);
    sum[L] = { overlap: o.overlap, rough: o.rough, wet: o.wet, wind: o.wind };
    return [b, `"${o.ui.banner}", ${o.h} m above rest, ${o.wind > 0 ? 'tailwind' : 'headwind'} ${Math.abs(o.wind).toFixed(1)} m/s`];
  });
  if (sum[L]) R.set('1 strip ground', L, !sum[L].overlap.length && sum[L].rough < 1 && !sum[L].wet, `flat to ${sum[L].rough} m` + (sum[L].overlap.length ? '; another strip claims part of it: ' + sum[L].overlap : '') + (sum[L].wet ? '; part under water' : ''));
  let o = null;
  await R.run('2 launch', L, async () => {
    o = await pg.evaluate((m, k) => T.checkLaunch(m, k), s.map, s.k); const b = [];
    if (!o.released) return [[o.deadInLaunch ? 'crashed during the launch' : `never released (120 s), stuck in "${o.stuck}"`]];
    if (o.minGap < -0.05) b.push(`glider ${-o.minGap} m below ground`); if (o.minExt < -0.02) b.push(`wingtip/nose ${-o.minExt} m below ground`); if (o.relV < 15) b.push(`released at only ${o.relV} m/s`); if (o.worst > 0.5) b.push(`position jumped ${o.worst} m in one step`);
    return [b, `${o.t} s, release ${o.relH} m at ${o.relV} m/s, phases ${o.phases.map(p => p[0] + '@' + (p[1] / 60).toFixed(1)).join(' ')}`];
  });
  sum[L] = Object.assign(sum[L] || {}, o);
  if (!o) continue;
  R.set('2 path clear', L, !o.hits.length, o.hits.length ? 'wing touches ' + o.hits.map(q => q[0] + ' at ' + q[1] + ' s').join(', ') : 'no tree, building or vehicle on the way');
  if (s.method === 'tow') R.set('2 tug above ground', L, o.tugMin === null ? null : o.tugMin > -0.1, o.tugMin === null ? 'tug position not exposed (launch.tug or LAUNCHERS.tow.tug with x,y,z)' : 'lowest ' + o.tugMin.toFixed(1) + ' m');
  if (!o.released) continue;
  const H = o.hand, hb = []; if (H.jump > 0.3) hb.push(`position jump ${H.jump} m`); if (H.sp > 1.5) hb.push(`speed step ${H.sp} m/s`); if (H.att > 4) hb.push(`attitude step ${H.att}°`); if (H.after < 10) hb.push('no free flight after release');
  R.set('2 handover', L, !hb.length, hb.length ? hb.join('; ') : `steps ${H.jump} m, ${H.sp} m/s, ${H.att}°, nose ${H.pitch}°`);
  const c = s.method === 'catapult' ? '2 25 s hands-off (catapult)' : '2 25 s hands-off', tl = `height every 5 s: ${o.agl.join(' ')} m`;
  R.set(c, L, !o.dead && !(o.stop && !o.landed), o.dead ? `crashed after ${o.freeT} s, ${tl} ${o.crash}` : o.landed ? `came to rest on a strip after ${o.freeT} s, ${tl}` : o.stop ? `stopped on open ground, ${tl}` : `lowest ${o.freeGap} m, ${tl}`);
  // second launch, drawn: ready / during / just after / approach
  await R.run('9 shots', L, async () => {
    const f = n => `${TMP}${s.map}_${s.id}_${n}.png`, shot = async n => { await pg.evaluate(() => { T.draw(); }); await pg.screenshot({ path: f(n) }); };
    await pg.evaluate((m, k) => { T.start(m, k); T.frames(90); }, s.map, s.k); await shot(1);
    await pg.evaluate(n => { T.key('Space'); T.frames(n, () => !T.launch); }, Math.round(o.steps * 0.55)); await shot(2);
    const e = await pg.evaluate(() => { T.frames(7200, () => !T.launch); const p = T.ev('pos'), r = [p.x, p.y, p.z]; T.frames(25); return r; }); await shot(3);
    const d = Math.hypot(e[0] - o.pos[0], e[1] - o.pos[1], e[2] - o.pos[2]); R.set('2 repeatable', L, d < 0.01, `second launch released ${d.toFixed(3)} m from the first`);
    await pg.evaluate(k => { const a = T.approach(k, 0.12, 190); let i = 0; T.frames(40, () => { T.pilot(T.ev('strips').field(k), 0.12, a.aim); return false; }); T.hands(); }, s.k); await shot(4);
    return [[], '4 saved'];
  });
}
R.set('0 console errors, flight', 'all', !h.errors.length, h.errors.slice(0, 3).join(' | ') || 'none');
fs.writeFileSync(TMP + 'flight-data.json', JSON.stringify({ sites: S, data: sum }, null, 1)); R.save(true); await h.close();
