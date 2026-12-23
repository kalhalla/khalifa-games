// node probe.js <site> script.js [wreck] : run code in the game after the opening and rescue, print what each line block returns (blocks split by a line of ---)
const L = require('./lib.js'), src = L.fs.readFileSync(process.argv[3], 'utf8').split(/^---$/m);
L.run('probe', async (b, port) => { const g = await L.openPage(b, port, { w: +(process.env.VW || 420), h: +(process.env.VH || 420) }); await L.begin(g); await g.must(L.CAM); await g.must(L.fs.readFileSync(__dirname + '/faults_page.js', 'utf8'));
  await g.p.evaluate(() => { const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden!important}canvas.world-canvas{visibility:visible!important}'; document.head.appendChild(st); });
  let n = 0; for (const s of src) { if (/^\s*WRECK/.test(s)) { await L.enterWreck(g); continue; } const r = await g.ev(s); console.log('>>', JSON.stringify(r).slice(0, 3500)); if (/__shot/.test(s)) await g.p.screenshot({ path: `/tmp/tprobe_${n++}.png` }); } return {}; });
