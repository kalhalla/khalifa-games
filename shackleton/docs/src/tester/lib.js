// Shared by every tester stage: static server that counts bytes, Chrome, page set-up.
const puppeteer = require('/home/claude/h/node_modules/puppeteer-core'), fs = require('fs'), http = require('http'), path = require('path'), zlib = require('zlib');
const T = '/home/claude/team', site = process.argv[2], stage = process.argv[3] || '';
const OUT = `${T}/out_tester/${site}`; fs.mkdirSync(OUT, { recursive: true });
const root = `${process.env.SITEDIR || T + "/site"}/${site}`, sleep = ms => new Promise(r => setTimeout(r, ms));
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const PT = fs.readFileSync('/home/claude/khalifa-games/shackleton/docs/harness/playtest/pt_lib.js', 'utf8');
const served = [], missing = [];
function serve() {
  return new Promise(res => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u);
      fs.readFile(f, (e, d) => {
        if (e) { if (!/favicon/.test(u)) missing.push(u); r.writeHead(404); return r.end(); }
        served.push({ u, bytes: d.length, gz: /\.(html|js|glb)$/.test(u) ? zlib.gzipSync(d).length : d.length });
        r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d);
      });
    });
    s.listen(0, () => res({ s, port: s.address().port }));
  });
}
const launch = () => puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 1500000,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// Known noise, not a fault: no audio or speech in headless Chrome, driver chatter.
const NOISE = /TTS|GPU stall|swiftshader|GL Driver|AudioContext|favicon/i;
// opts: { w, h, query, storage, clock } ; storage = localStorage object put in before the game starts
async function openPage(b, port, opts) {
  opts = opts || {}; const p = await b.newPage(); await p.setViewport({ width: opts.w || 420, height: opts.h || 700 });
  const log = { errors: [], warnings: [], logs: [] };
  p.on('pageerror', e => { log.errors.push(e.message.slice(0, 300)); console.log('  PAGEERROR ' + e.message.slice(0, 300)); });
  p.on('console', m => { const t = m.text().slice(0, 300), k = m.type(); if (NOISE.test(t)) return;
    if (k === 'error') { if (!/Failed to load resource/.test(t)) log.errors.push('console: ' + t); }
    else if (/^warn/.test(k)) log.warnings.push(t); else log.logs.push(t); });
  // Seeded dice: the same world and the same robots every time. Clock: off until __vclock is set, then only __step moves it.
  await p.evaluateOnNewDocument((ls) => {
    let s = 12345; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647;
    try { if (!sessionStorage.getItem('__t')) { localStorage.clear(); for (const k in (ls || {})) localStorage.setItem(k, ls[k]); sessionStorage.setItem('__t', '1'); } } catch (e) { }
    const real = performance.now.bind(performance); window.__realNow = real; let vt = null;
    performance.now = () => vt === null ? real() : vt; window.__vclock = d => { vt = (vt === null ? 1e6 : vt) + d; };
  }, opts.storage || null);
  const t0 = Date.now();
  await p.goto(`http://localhost:${port}/shackleton/index.html?debug${opts.query || ''}`, { waitUntil: 'load', timeout: 240000 });
  let ready = false;
  for (let k = 0; k < 480; k++) { if (await p.evaluate(() => { const e = document.getElementById('loading'); return !e || e.classList.contains('hide'); })) { ready = true; break; } await sleep(250); }
  const loadSecs = +((Date.now() - t0) / 1000).toFixed(1);
  if (!ready) throw new Error('game never finished loading');
  const ev = async src => { try { return await p.evaluate(s => { const v = window.__shk(s); return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, src); } catch (e) { return { __err: e.message.slice(0, 600) }; } };
  await ev(PT);
  if (opts.clock !== false) await ev(`(()=>{const o=window.__step;window.__step=(n,dt)=>{for(let i=0;i<n;i++){__vclock((dt||1/30)*1000);o(1,dt)}};__vclock(0);return 1})()`);
  const must = async src => { const r = await ev(src); if (r && r.__err) throw new Error(r.__err); return r; };
  return { p, ev, must, log, loadSecs };
}
// Finish the opening, stand up, free P-03, as look.js does.
async function begin(g, noRescue) {
  await sleep(2500); await g.p.keyboard.press('Enter'); await g.must('__step(1300);1');
  if (noRescue) return;
  await stand(g); await rescueP03(g);
}
const stand = g => g.must(`keys['w']=true;__step(60);keys['w']=false;__step(30);1`);
async function rescueP03(g) {
  const r = await g.must(`(()=>{__pt.place(rescue.top.x,rescue.top.z);__step(3);const r=__pt.act('^free P-03$',{stay:true});__pt.settleReach();__step(150);return r})()`);
  if (!r.ok) throw new Error('could not free P-03: ' + JSON.stringify(r)); await sleep(1500); await g.must('__step(5);1');
}
async function enterWreck(g) {
  await g.must('enterWreckLevel();1'); await sleep(900); await g.must('__step(420);1'); await sleep(300);
  if (await g.must('level.id') !== 'wreck') throw new Error('did not get into the wreck');
}
const CAM = `window.__hide=()=>{if(interactMarker)interactMarker.visible=false;scene.traverse(o=>{if(o.isSprite&&o!==wreckLevel.flare)o.visible=false})};
window.__cam=(c,l,fov)=>{camera.fov=fov||45;camera.position.set(...c);camera.lookAt(...l);camera.updateProjectionMatrix();camera.updateMatrixWorld();__hide();updateSuitLamp()};
window.__orbCam=(t,d,e,a,f)=>{e*=Math.PI/180;a*=Math.PI/180;__cam([t[0]+d*Math.cos(e)*Math.sin(a),t[1]+d*Math.sin(e),t[2]+d*Math.cos(e)*Math.cos(a)],t,f)};
window.__line=(x,z,h)=>{__pt.place(x,z,h);__step(1);robots.forEach((r,i)=>{const s=robotStates[i],px=x+Math.cos(h)*(i+1)*1.3,pz=z-Math.sin(h)*(i+1)*1.3;s.pinned=null;s.emote=null;s.scripted={x:px,z:pz};s.pos.set(px,shackletonScene.getGroundY(px,pz)+0.5,pz);s.heading=h;s.state='idle';s.stateTimer=9;s.target=null;r.position.copy(s.pos);r.rotation.y=h});__step(8);robotStates.forEach(s=>{s.emote=null});__step(1)};1`;
const save = (name, o) => fs.writeFileSync(`${OUT}/${name}.json`, JSON.stringify(o, null, 1));
// Run a stage: result JSON is only written by a stage that got to its end, so a crash reads as UNTESTED.
function run(name, fn) {
  try { fs.unlinkSync(`${OUT}/${name}.json`); } catch (e) { }
  (async () => {
    const t0 = Date.now(), { s, port } = await serve(), b = await launch();
    try { const r = await fn(b, port); r.secs = +((Date.now() - t0) / 1000).toFixed(0); r.missing = [...new Set(missing)]; save(name, r); console.log(`${name}: finished in ${r.secs} s`); }
    finally { await b.close(); s.close(); }
    process.exit(0);
  })().catch(e => { console.log(`${name}: DID NOT FINISH — ${e.message}`); process.exit(2); });
}
module.exports = { run, openPage, begin, stand, rescueP03, enterWreck, CAM, OUT, T, site, stage, sleep, fs, path, served, missing, save };
