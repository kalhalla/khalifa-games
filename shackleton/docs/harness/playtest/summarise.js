// Shackleton — summarise playtest reports.
//
//   node summarise.js reports/*        (any mix of .txt and .json)
//
// Each file is either a report a tester pasted (the text from SEND / COPY,
// which ends with a "--- data ---" line of JSON) or a file from SAVE AS FILE.
// Prints one markdown summary: how far each tester got, the median time to
// each beat, every stuck point, the event counts, ratings, devices and
// frame rate. No dependencies.
const fs = require('fs');

const files = process.argv.slice(2);
if (!files.length) { console.log('usage: node summarise.js <report files…>'); process.exit(1); }

function parse(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const out = [];
  try { const r = JSON.parse(raw); if (r.kind === 'shackleton-playtest') return [r]; } catch (e) { }   // a SAVE AS FILE download
  // a file may hold several pasted reports one after another
  const chunks = raw.includes('--- data') ? raw.split(/^--- data.*---$/m).slice(1) : [raw];
  for (const c of chunks) {
    const line = c.trim().split('\n').find(l => l.trim().startsWith('{'));
    if (!line) continue;
    try { const r = JSON.parse(line.trim()); if (r.kind === 'shackleton-playtest') out.push(r); } catch (e) { console.error('could not read data in ' + file); }
  }
  return out;
}

const mmss = (s) => { s = Math.round(s || 0); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const reports = files.flatMap(parse);
// story order, for "furthest" (sessions can be continued out of order)
const ORDER = ['opening-done', 'stood-up', 'rescue-stack', 'rescued', 'entered-wreck', 'stabiliser-powered', 'stabiliser-solved',
  'brace-found', 'brace-lifted', 'brace-taken', 'memory-M01_HANDS', 'left-wreck-with-brace', 'flyer-repaired', 'ice-reached',
  'ice-power', 'ice-rock-cleared', 'ice-solved', 'memory-M02_COLD_ROOM', 'demo-end', 'demo-end-card'];
const CP_RANK = { rescued: 'rescued', stabilised: 'stabiliser-solved', brace: 'brace-taken', flyer: 'flyer-repaired', ice: 'ice-solved' };
if (!reports.length) { console.log('no reports found'); process.exit(1); }

// One tester = one report. Their play may span sessions (Continue after a
// refresh): beats are joined in order, each session's time added on.
const testers = reports.map((r, i) => {
  const sess = r.sessions.slice().sort((a, b) => (a.opened < b.opened ? -1 : 1));
  const beats = [], events = [], feedback = [], fps = [];
  let offset = 0;
  for (const s of sess) {
    for (const b of s.beats) beats.push(Object.assign({}, b, { t: b.t + offset }));
    for (const e of s.events) events.push(Object.assign({}, e, { t: e.t + offset }));
    for (const f of s.feedback || []) feedback.push(f);
    fps.push(...(s.fps || []).filter(v => v > 0));
    offset += s.play || 0;
  }
  const cur = sess.find(s => s.id === r.current) || sess[sess.length - 1];
  const name = (feedback.find(f => f.name) || {}).name || 'tester ' + (i + 1);
  let top = null;
  for (const b of beats) if (ORDER.indexOf(b.name) >= (top ? ORDER.indexOf(top.name) : -1)) top = b;
  return { name, build: r.build, device: cur.device, beats, events, feedback, fps, play: offset, furthest: top ? top.label : 'the start' };
});

const L = [];
L.push(`# Shackleton playtest summary — ${testers.length} tester${testers.length > 1 ? 's' : ''}`);
L.push('');
L.push(`Builds: ${[...new Set(testers.map(t => t.build))].join(', ')}`);
L.push('');
L.push('## Who got how far');
L.push('');
L.push('| Tester | Played | Furthest | Rating | Stuck | Blackouts | Stack falls | Device | FPS avg / low |');
L.push('|---|---|---|---|---|---|---|---|---|');
for (const t of testers) {
  const n = (k) => t.events.filter(e => e.name === k).length;
  const rate = (t.feedback.filter(f => f.rate).pop() || {}).rate;
  const fs = t.fps.slice().sort((a, b) => a - b);
  const fpsTxt = fs.length ? Math.round(fs.reduce((a, b) => a + b, 0) / fs.length) + ' / ' + fs[Math.floor(fs.length * 0.05)] : '—';
  const d = t.device || {}, ua = d.ua || '';
  const dev = (/iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'other') + ' ' + (d.w || '?') + '×' + (d.h || '?');
  L.push(`| ${t.name} | ${mmss(t.play)} | ${t.furthest} | ${rate ? rate + '/5' : '—'} | ${n('stuck')} | ${n('blackout')} | ${n('stack-fall')} | ${dev} | ${fpsTxt} |`);
}
L.push('');
L.push('## Time to each beat (median across testers who reached it)');
L.push('');
L.push('| Beat | Reached by | Median time | Median gap from previous beat |');
L.push('|---|---|---|---|');
const order = [];
for (const t of testers) for (const b of t.beats) if (!order.find(o => o.name === b.name)) order.push({ name: b.name, label: b.label });
for (const o of order) {
  const at = [], gap = [];
  for (const t of testers) {
    const i = t.beats.findIndex(b => b.name === o.name); if (i < 0) continue;
    at.push(t.beats[i].t); gap.push(t.beats[i].t - (i ? t.beats[i - 1].t : 0));
  }
  L.push(`| ${o.label} | ${at.length}/${testers.length} | ${mmss(median(at))} | ${mmss(median(gap))} |`);
}
L.push('');
L.push('## Stuck points');
L.push('');
const stuck = testers.flatMap(t => t.events.filter(e => e.name === 'stuck').map(e => Object.assign({ who: t.name }, e)));
if (!stuck.length) L.push('None logged.');
for (const e of stuck) L.push(`- **${e.who}** at ${mmss(e.t)}: ${e.mins} min on "${e.obj || '—'}" after *${e.after || 'the start'}* (${e.at.lvl} ${e.at.x}, ${e.at.z})`);
L.push('');
L.push('## Other events');
L.push('');
const tally = {};
for (const t of testers) for (const e of t.events) if (!['objective', 'level', 'start', 'saved', 'feedback-open', 'feedback-sent'].includes(e.name)) tally[e.name] = (tally[e.name] || 0) + 1;
L.push(Object.keys(tally).length ? Object.entries(tally).map(([k, v]) => `${k} ×${v}`).join(' · ') : 'None.');
L.push('');
L.push('## What they said');
for (const t of testers) {
  const f = t.feedback.filter(x => x.stuck || x.like || x.bug);
  if (!f.length) continue;
  L.push('');
  L.push(`**${t.name}**`);
  for (const x of f) {
    if (x.stuck) L.push(`- Stuck/confused: ${x.stuck}`);
    if (x.like) L.push(`- Liked: ${x.like}`);
    if (x.bug) L.push(`- Broken/annoying: ${x.bug}`);
  }
}
console.log(L.join('\n'));
