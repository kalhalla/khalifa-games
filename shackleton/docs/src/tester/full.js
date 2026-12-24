// Shackleton — scripted full run of the demo (playtest kit, v0.25.0).
//
//   node fullrun.js [outDir]
//   env URL   page to load (default http://localhost:8765/shackleton/index.html)
//       SAVE  1 = after each checkpoint, open a fresh page, Continue, and
//             check the restored state matches (default 1)
//
// Plays the whole demo through the game's own interaction code (the same
// candidates and fire() calls that E / a tap uses), beat by beat:
// wake → stand → free P-03 → airlock in → stabiliser (three jobs + panel)
// → brace with M-08 → airlock out → install at the Flyer → ice pocket
// (battery, rock, mirror, reflector) → Cold room memory → demo-end card.
// The walking between beats is teleported: climbing and walking have their
// own tests (boulders/climb_hops.js, boulders/walk_test.js).
//
// Each beat is asserted on game state, screenshotted, and checked against
// the game's own beat log. Exit code 1 if anything fails.
// See README.md in this folder for the harness set-up.
// MADE BY mkfull.py from docs/harness/playtest/fullrun.js. node full.js <site> main | resume <checkpoint>
const http = require('http');
const puppeteer = require('/home/claude/h/node_modules/puppeteer-core');
const fs = require('fs');
const path = require('path');

const T = '/home/claude/team', SITE = process.argv[2], MODE = process.argv[3], CP = process.argv[4];
const OUT = T + '/out_tester/' + SITE + '/full', JOUT = T + '/out_tester/' + SITE + '/full_' + (CP || 'main') + '.json';
const problems = [], warnings = new Set();
try { fs.unlinkSync(JOUT); } catch (e) { }
let BASE;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => { const f = path.join(process.env.SITEDIR || T + '/site', SITE, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const CHECK_SAVE = process.env.SAVE !== '0';
const LIB = fs.readFileSync('/home/claude/khalifa-games/shackleton/docs/harness/playtest/pt_lib.js', 'utf8');
fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const results = [];
let failed = 0;

async function launch() {
  return puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
}

async function openPage(browser, query, keepStorage) {
  const p = await browser.newPage();
  await p.setViewport({ width: 960, height: 540 });
  p.on('pageerror', e => { console.log('  PAGEERROR ' + e.message); problems.push('page error: ' + e.message.slice(0, 200)); failed++; });
  p.on('console', m => { const t = m.text(); if (/^warn/.test(m.type()) && !/TTS|GPU|GL Driver/.test(t)) warnings.add(t.slice(0, 200)); if (m.type() === 'error' && !/404|Failed to load|TTS/.test(t)) console.log('  CONSOLE ' + t.slice(0, 200)); });
  if (keepStorage) { const ls = JSON.parse(fs.readFileSync(path.join(OUT, 'storage_' + CP + '.json'))); await p.evaluateOnNewDocument(ls => { if (!sessionStorage.getItem('__pt')) { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__pt', '1'); } }, ls); }
  if (!keepStorage) {   // a clean start: no save, no log from an earlier run
    await p.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('__ptcleared')) { localStorage.clear(); sessionStorage.setItem('__ptcleared', '1'); } } catch (e) { } });
  }
  await p.goto(BASE + query, { waitUntil: 'load', timeout: 180000 });
  for (let k = 0; k < 120; k++) {
    if (await p.evaluate(() => { const e = document.getElementById('loading'); return !e || e.classList.contains('hide'); })) break;
    await sleep(1000);
  }
  await p.evaluate(s => window.__shk(s), LIB);
  const ev = async (src) => {
    try { return await p.evaluate(s => { const v = window.__shk(s); return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, src); }
    catch (e) { return { __err: e.message }; }
  };
  // Step game frames, letting real time pass between chunks so the game's
  // setTimeout() calls (level fades, objectives, the panel's win) can fire.
  const play = async (n, chunk) => { chunk = chunk || 30; for (let i = 0; i < n; i += chunk) { await ev(`__step(${Math.min(chunk, n - i)})`); await sleep(60); } };
  const shot = async (name) => { await ev('__pt.shot()'); await p.screenshot({ path: path.join(OUT, name + '.png') }); };
  return { p, ev, play, shot };
}

function check(beat, cond, msg, extra) {
  if (!cond) { failed++; problems.push(beat + ': ' + msg + (extra ? ' ' + JSON.stringify(extra).slice(0, 300) : '')); console.log(`  FAIL ${beat}: ${msg}` + (extra ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); }
  return !!cond;
}

// ── the beats ──
function beats(g) {
  const { ev, play } = g;
  const act = async (re, opts) => {
    const r = await ev(`__pt.act(${JSON.stringify(re)}, ${JSON.stringify(opts || {})})`);
    if (!r || !r.ok) throw new Error(`act ${re}: ` + JSON.stringify(r));
    await ev('__pt.settleReach()');
    await play(10);
    return r;
  };
  // Memories play in real time (they await setTimeout), so wait on the clock.
  const waitFor = async (expr, secs) => { for (let i = 0; i < secs; i++) { if (await ev(expr)) return true; await sleep(1000); await play(30); } return !!(await ev(expr)); };
  return [
    { name: 'wake', async run() {
        await g.p.keyboard.press('Enter');
        await play(1300, 100);
      }, ok: s => s.lvl === 'crater' && /P-03/.test(s.obj) },
    { name: 'stand', async run() {
        await ev("keys['w'] = true"); await play(60); await ev("keys['w'] = false"); await play(30);
      }, ok: s => !s.seated },
    { name: 'rescue', async run() {
        await ev('__pt.place(rescue.top.x, rescue.top.z)'); await play(3);
        await act('^free P-03$', { stay: true });
        await play(150); await sleep(5400); await play(10);                    // objective arrives on a 4.5 s timer
      }, ok: s => s.rescued && /enter the wreck/.test(s.obj) },
    { name: 'airlock-in', async run() {
        await act('^enter the wreck$');
        await play(420);
      }, ok: s => s.lvl === 'wreck' && s.inWreck && /stabiliser/.test(s.obj) },
    { name: 'stabiliser-jobs', async run() {
        await ev('__pt.place(STAB_POS.x + 2.5, STAB_POS.z)'); await play(3);
        await act('^pick up the battery$'); await act('^seat the battery$', { stay: true });
        await act('^pick up the cable plug$'); await act('^plug in the cable$', { stay: true });
        await ev('__pt.pick(wreckInterior.parts.plateA)'); await play(10); await ev('putDown(STAB_POS.x + 2.2, STAB_POS.z - 0.4)'); await play(5);
        await ev('__pt.pick(wreckInterior.parts.plateB)'); await play(10); await ev('putDown(STAB_POS.x + 2.2, STAB_POS.z + 0.6)'); await play(5);
        await sleep(1300); await play(30);
      }, ok: s => s.panelReady && /panel/.test(s.obj) },
    { name: 'stabiliser-panel', async run() {
        await act('^open the stabiliser panel$');
        const r = await ev(`(() => { const s = O2Panel._state();
          for (let i = 0; i < s.turns.length; i++) { let g = 0; while ((s.turns[i] & 3) && g++ < 4) O2Panel._turn(i); }
          if (!s.routed) return { routed: false };
          s.marks.forEach((m, k) => O2Panel._setDial(k, m.pressure)); O2Panel._engage(); return { routed: s.routed, won: s.won }; })()`);
        check('stabiliser-panel', r && r.won, 'panel not solved', r);
        await sleep(2300); await play(600);
      }, ok: s => s.stab && s.cap === 120 && s.s4 },
    { name: 'brace', async run() {
        await ev('__pt.place(braceV2.B.x + 1.0, braceV2.B.z + 2.4)'); await play(3);
        await act('grip the lifting lug'); await play(240);                    // M-08 walks to the good lug
        await act('^open the pressure valve$'); await play(90);
        await act('^pull the locking pin$'); await play(240);                  // the ram lies down, he lifts to 48°
        await act('^pick up the small panel$'); await act('^prop the plate with the panel$', { stay: true });
        await play(360);                                                       // he lets go, walks round, pulls it free
        await act('^take the structural brace$'); await play(30);
        await waitFor('shackletonMemory.hasFired("M01_HANDS") && !shackletonMemory.isActive()', 150);   // M01 "Hands" plays out
      }, ok: s => s.braceHeld && s.m01 && !s.memActive && /install/.test(s.obj) },
    { name: 'airlock-out', async run() {
        await act('^leave the wreck$'); await play(300);
        await sleep(500); await play(120);
      }, ok: s => s.lvl === 'crater' && s.braceHeld },
    { name: 'flyer', async run() {
        await act('^install the structural brace$'); await play(500);
        await sleep(800); await play(60);
      }, ok: s => s.flyer && s.s6 },
    { name: 'ice-power', async run() {
        await act('^pick up the battery pack$'); await act('^connect the battery pack$', { stay: true });
      }, ok: s => s.power },
    { name: 'ice-rock', async run() {
        await act('^pick up the regolith chunk$');
        await ev('__pt.place(iceV2.R.u + ICE_POCKET.x - 3.0, iceV2.R.v + ICE_POCKET.z - 2.5)'); await play(5);
        await ev('putDown(player.pos.x, player.pos.z)'); await play(5);
      }, ok: s => s.cleared },
    { name: 'ice-light', async run() {
        const F = await ev('(() => { const f = iceV2.FOOT.find(f => f.id === 1); return { x: ICE_POCKET.x + f.u, z: ICE_POCKET.z + f.v }; })()');
        await ev(`__pt.place(${F.x + 0.4}, ${F.z + 1.4})`); await play(3);
        await act('^set the mirror up here$', { stay: true }); await play(20);
        const sol = await ev('__pt.solveIce()');
        check('ice-light', sol && sol.ok, 'no reflector angle reaches the ice', sol);
        await play(90);
      }, ok: s => s.aligned && s.ice && s.cap === 160 },
    { name: 'cold-room', async run() {
        await waitFor('shackletonMemory.hasFired("M02_COLD_ROOM")', 20);     // fired from a 9.5 s timer
        await waitFor('!shackletonMemory.isActive()', 150);
      }, ok: s => s.m02 && !s.memActive },
    { name: 'demo-end', async run() {
        await waitFor('demoEnd.card', 60);
      }, ok: s => s.card },
    // only used when continuing a save
    { name: 'airlock-in-again', resumeOnly: true, async run() {
        await act('^enter the wreck$');
        await play(420);
        await ev('__pt.place(STAB_POS.x + 2.5, STAB_POS.z)'); await play(30);   // through the inner door, so it shuts
      }, ok: s => s.lvl === 'wreck' && s.stab },
    { name: 'roam', resumeOnly: true, async run() {
        await ev("keys['w'] = true"); await play(90); await ev("keys['w'] = false"); await play(10);
      }, ok: s => !s.seated && !s.demoEnd && s.ice && /explore/.test(s.obj) },
  ];
}

// The beat log the game keeps (window.shackletonPlaytest), if this build has it.
const LOG_BEATS = { wake: 'opening-done', stand: 'stood-up', rescue: 'rescued', 'airlock-in': 'entered-wreck',
  'stabiliser-jobs': 'stabiliser-powered', 'stabiliser-panel': 'stabiliser-solved', brace: 'brace-taken',
  'airlock-out': 'left-wreck-with-brace', flyer: 'flyer-repaired', 'ice-power': 'ice-power', 'ice-rock': 'ice-rock-cleared', 'ice-light': 'ice-solved',
  'cold-room': 'memory-M02_COLD_ROOM', 'demo-end': 'demo-end-card' };
const CHECKPOINT_AFTER = { rescue: 'rescued', 'stabiliser-panel': 'stabilised', brace: 'brace', flyer: 'flyer', 'ice-light': 'ice' };

// After Continue, play on from the checkpoint to the end of the demo.
const CONTINUE = {
  rescued:    ['stand', 'airlock-in', 'stabiliser-jobs', 'stabiliser-panel', 'brace', 'airlock-out', 'flyer', 'ice-power', 'ice-rock', 'ice-light', 'cold-room', 'demo-end'],
  stabilised: ['stand', 'airlock-in-again', 'brace', 'airlock-out', 'flyer', 'ice-power', 'ice-rock', 'ice-light', 'cold-room', 'demo-end'],
  brace:      ['stand', 'flyer', 'ice-power', 'ice-rock', 'ice-light', 'cold-room', 'demo-end'],
  flyer:      ['stand', 'ice-power', 'ice-rock', 'ice-light', 'cold-room', 'demo-end'],
  ice:        ['stand', 'roam'],
};
const PLAY_ON = process.env.PLAYON !== '0';
async function checkResume(browser, cp, want) {
  const g = await openPage(browser, '?debug', true);           // same storage: the save is there
  const title = await g.ev(`(() => { const c = document.getElementById('title-continue'); return { shown: !!c && getComputedStyle(c).display !== 'none', text: c && c.textContent }; })()`);
  check('resume ' + cp, title && title.shown, 'Continue button not shown', title);
  await g.p.keyboard.press('Enter');
  await g.play(400, 100);
  await sleep(1000); await g.play(60);
  const s = await g.ev('__pt.state()');
  const ok = check('resume ' + cp, want(s), 'restored state wrong', s);
  await g.shot('resume_' + cp);
  // a refresh must not lose the checkpoint either
  const save = await g.ev(`JSON.parse(localStorage.getItem('shackleton.save.v1') || 'null')`);
  check('resume ' + cp, save && save.cp === cp, 'save changed after resuming', save);
  const log = await g.ev(`({ ev: shackletonPlaytest.events().filter(e => e.name === 'resumed').map(e => e.cp), beats: shackletonPlaytest.beats().map(b => b.name) })`);
  check('resume ' + cp, log && log.ev.includes(cp), 'no "resumed" event in the log', log);
  check('resume ' + cp, log && !log.beats.includes('rescued'), 'restored beats were logged as this session\'s progress', log);
  let on = true;
  if (ok && PLAY_ON) {
    const all = beats(g), byName = Object.fromEntries(all.map(b => [b.name, b]));
    for (const n of CONTINUE[cp]) {
      let err = null; try { await byName[n].run(); } catch (e) { err = e.message; }
      await sleep(900); await g.play(3);
      const st = await g.ev(`Object.assign(__pt.state(), { seated: rescueSit.active })`);
      const good = !err && byName[n].ok(st);
      if (!good) { check('resume ' + cp, false, 'play-on beat "' + n + '" failed' + (err ? ': ' + err : ''), st); on = false; await g.shot('resume_' + cp + '_fail_' + n); break; }
    }
    if (on) await g.shot('resume_' + cp + '_end');
    console.log(`     ${on ? 'played on to the end' : 'could not play on'} (${CONTINUE[cp].length} beats)`);
  }
  await g.p.close();
  return ok && on;
}
const RESUME_WANT = {
  rescued:    s => s.rescued && !s.stab && s.lvl === 'crater' && /enter the wreck/.test(s.obj),
  stabilised: s => s.rescued && s.stab && s.cap === 120 && s.s4 && !s.braceHeld && /brace|wreck/.test(s.obj),
  brace:      s => s.stab && s.braceHeld && s.m01 && !s.memActive && /install/.test(s.obj),
  flyer:      s => s.flyer && s.s6 && !s.ice && /ice pocket/.test(s.obj),
  ice:        s => s.ice && s.m02 && s.cap === 160 && !s.memActive && !s.demoEnd,
};

(async () => {
  await new Promise(r => srv.listen(0, r)); BASE = 'http://localhost:' + srv.address().port + '/shackleton/index.html';
  const browser = await launch();
  const t0 = Date.now();
  const finish = async (o) => { fs.writeFileSync(JOUT, JSON.stringify(Object.assign(o, { failed, problems, warnings: [...warnings], secs: +((Date.now() - t0) / 1000).toFixed(0) }), null, 1)); await browser.close(); process.exit(0); };
  if (MODE === 'resume') { const r = await checkResume(browser, CP, RESUME_WANT[CP]); console.log((r ? 'ok   ' : 'FAIL ') + 'resume ' + CP); return finish({ ok: r && !failed, playedOn: PLAY_ON, beats: CONTINUE[CP].length }); }
  const g = await openPage(browser, '?debug', false);
  const build = await g.ev('BUILD_VERSION');
  console.log('Shackleton full run · ' + build + ' · ' + BASE);
  await g.ev(`window.__ptStateExtra = 1`);
  for (const b of beats(g).filter(b => !b.resumeOnly)) {
    const tb = Date.now();
    let err = null;
    try { await b.run(); } catch (e) { err = e.message; }
    await sleep(900); await g.play(3);                                       // setObjective shows its text after 700 ms
    const s = await g.ev(`Object.assign(__pt.state(), { seated: rescueSit.active })`);
    const ok = !err && check(b.name, b.ok(s), 'state check failed', s);
    if (err) check(b.name, false, err);
    await g.shot(String(results.length + 1).padStart(2, '0') + '_' + b.name);
    // the game's own beat log should have seen it too
    const hasLog = await g.ev(`!!window.shackletonPlaytest`);
    let logged = null;
    if (hasLog) {
      logged = await g.ev(`shackletonPlaytest.beats().some(b => b.name === ${JSON.stringify(LOG_BEATS[b.name])})`);
      check(b.name, logged, 'beat log has no "' + LOG_BEATS[b.name] + '"');
    }
    results.push({ beat: b.name, ok, secs: ((Date.now() - tb) / 1000).toFixed(1), obj: s.obj, logged });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${b.name.padEnd(17)} ${((Date.now() - tb) / 1000).toFixed(1).padStart(5)} s  ${s.obj ? '"' + s.obj + '"' : ''}`);
    if (!ok) break;
    const cp = CHECKPOINT_AFTER[b.name];
    if (cp && hasLog) {
      const save = await g.ev(`JSON.parse(localStorage.getItem('shackleton.save.v1') || 'null')`);
      check('save ' + cp, save && save.cp === cp, 'no checkpoint saved', save);
      if (save && save.cp === cp) fs.writeFileSync(path.join(OUT, 'storage_' + cp + '.json'), JSON.stringify(await g.p.evaluate(() => Object.assign({}, localStorage))));
    }
  }
  if (await g.ev('!!window.shackletonPlaytest')) {
    const rep = await g.ev('shackletonPlaytest.report()');
    fs.writeFileSync(path.join(OUT, 'beat-log.json'), JSON.stringify(rep, null, 1));
  }
  console.log(`${failed ? 'FAILED (' + failed + ')' : 'PASSED'} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return finish({ build, results, wanted: beats(g).filter(b => !b.resumeOnly).length, ok: !failed });
})().catch(e => { console.log('full: DID NOT FINISH — ' + e.message); process.exit(2); });
