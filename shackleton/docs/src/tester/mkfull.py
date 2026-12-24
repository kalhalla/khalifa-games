# full.js = the repo's fullrun.js with: our server and page set-up address, real frame loop kept, one checkpoint per process
s=open('/home/claude/khalifa-games/shackleton/docs/harness/playtest/fullrun.js').read()
def r(a,b,n=1):
    global s
    assert s.count(a)>=1,a
    s=s.replace(a,b,n)
r("const puppeteer = require('puppeteer-core');","// MADE BY mkfull.py from docs/harness/playtest/fullrun.js. node full.js <site> main | resume <checkpoint>\nconst http = require('http');\nconst puppeteer = require('/home/claude/h/node_modules/puppeteer-core');")
r("const OUT = process.argv[2] || '/tmp/fullrun';","const T = '/home/claude/team', SITE = process.argv[2], MODE = process.argv[3], CP = process.argv[4];\nconst OUT = T + '/out_tester/' + SITE + '/full', JOUT = T + '/out_tester/' + SITE + '/full_' + (CP || 'main') + '.json';\nconst problems = [], warnings = new Set();\ntry { fs.unlinkSync(JOUT); } catch (e) { }")
r("const BASE = process.env.URL || 'http://localhost:8765/shackleton/index.html';","let BASE;\nconst mime = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };\nconst srv = http.createServer((q, r) => { const f = path.join(process.env.SITEDIR || T + '/site', SITE, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });")
r("path.join(__dirname, 'pt_lib.js')","'/home/claude/khalifa-games/shackleton/docs/harness/playtest/pt_lib.js'")
r("'--use-gl=swiftshader'","'--use-gl=angle', '--use-angle=swiftshader'")
r("{ console.log('  PAGEERROR ' + e.message); failed++; }","{ console.log('  PAGEERROR ' + e.message); problems.push('page error: ' + e.message.slice(0, 200)); failed++; }")
r("p.on('console', m => { const t = m.text();","p.on('console', m => { const t = m.text(); if (/^warn/.test(m.type()) && !/TTS|GPU|GL Driver/.test(t)) warnings.add(t.slice(0, 200));")
r("{ failed++; console.log(`  FAIL","{ failed++; problems.push(beat + ': ' + msg + (extra ? ' ' + JSON.stringify(extra).slice(0, 300) : '')); console.log(`  FAIL")
# a resume page gets the storage that the main run had at that checkpoint
r("if (!keepStorage) {","if (keepStorage) { const ls = JSON.parse(fs.readFileSync(path.join(OUT, 'storage_' + CP + '.json'))); await p.evaluateOnNewDocument(ls => { if (!sessionStorage.getItem('__pt')) { localStorage.clear(); for (const k in ls) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__pt', '1'); } }, ls); }\n  if (!keepStorage) {")
i=s.index("      if (CHECK_SAVE && save && save.cp === cp) {"); j=s.index("    }\n  }\n  if (await g.ev('!!window.shackletonPlaytest'))")
s=s[:i]+"      if (save && save.cp === cp) fs.writeFileSync(path.join(OUT, 'storage_' + cp + '.json'), JSON.stringify(await g.p.evaluate(() => Object.assign({}, localStorage))));\n"+s[j:]
r("  const browser = await launch();\n  const t0 = Date.now();","""  await new Promise(r => srv.listen(0, r)); BASE = 'http://localhost:' + srv.address().port + '/shackleton/index.html';
  const browser = await launch();
  const t0 = Date.now();
  const finish = async (o) => { fs.writeFileSync(JOUT, JSON.stringify(Object.assign(o, { failed, problems, warnings: [...warnings], secs: +((Date.now() - t0) / 1000).toFixed(0) }), null, 1)); await browser.close(); process.exit(0); };
  if (MODE === 'resume') { const r = await checkResume(browser, CP, RESUME_WANT[CP]); console.log((r ? 'ok   ' : 'FAIL ') + 'resume ' + CP); return finish({ ok: r && !failed, playedOn: PLAY_ON, beats: CONTINUE[CP].length }); }""")
i=s.index("  fs.writeFileSync(path.join(OUT, 'results.json')"); j=s.index("})();",i)
s=s[:i]+"  console.log(`${failed ? 'FAILED (' + failed + ')' : 'PASSED'} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);\n  return finish({ build, results, wanted: beats(g).filter(b => !b.resumeOnly).length, ok: !failed });\n"+s[j:]
r("})();\n","})().catch(e => { console.log('full: DID NOT FINISH — ' + e.message); process.exit(2); });\n") if s.rstrip().endswith("})();") else None
open('full.js','w').write(s)
