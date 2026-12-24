// Headless renderer for GLIDER. usage: node play.mjs steps.json|'<inline JSON>'
//   steps: [[js, "out.png"|null], ...]  — js is evaluated in the page with `g` (the hook below) in scope; its value is printed.
//   After each step with an output name ONE frame is rendered and saved. The page's own loop is stopped: nothing moves unless you step it.
// env: ROOT dir with index.html (default ../build)   W,H (960x540)   QS e.g. '?q=low'   TOUCH=1
import puppeteer from 'puppeteer-core'; import http from 'http'; import fs from 'fs'; import path from 'path';
const root = process.env.ROOT || '/home/claude/work/build';
const HOOK = `
const _rr = renderer.render.bind(renderer); let _cam = null, _t = performance.now();
renderer.render = (s, c) => { if (window.__skip) return; if (_cam && c === camera) { c.position.set(..._cam.slice(0,3)); c.up.set(0,1,0); c.lookAt(..._cam.slice(3,6)); if (_cam[6]) { c.fov = _cam[6]; c.updateProjectionMatrix(); } c.updateMatrixWorld(); } _rr(s, c); };
window.g = { THREE, ATMO, renderer, scene, camera, pos, vel, quat, keys, glider, sun, startGame: (a,b,c,d) => startGame(a,b,c,d), startDaily, respawn, physicsStep, launchKey: () => launchKey(),
  get world() { return world; }, get air() { return air; }, get strips() { return strips; }, get rings() { return rings; }, get launch() { return launch; },
  get dead() { return dead; }, get landed() { return landed; }, get rolling() { return rolling; }, get distance() { return distance; }, get score() { return score; }, get mapId() { return mapId; },
  $: id => document.getElementById(id),
  ev: s => eval(s),                                  // read any module-scope variable: g.ev('wreck.length')
  // put the glider somewhere in level flight (yaw about +Y, pitch>0 = nose down)
  place(x, y, z, yaw = 0, speed = 30, pitch = 0, roll = 0) { launch = null; pos.set(x, y, z); quat.setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ')); vel.set(0, 0, speed).applyQuaternion(quat); camPos.copy(pos).addScaledVector(vel, -0.36); camPos.y += 3.4; _cam = null; },
  // fixed debug camera (null = the game's own camera)
  cam(...a) { _cam = a[0] === null ? null : a; },
  // advance the REAL frame loop n frames of 1/60 s; only the last one is drawn
  run(n = 1) { for (let i = 0; i < n; i++) { window.__skip = i < n - 1; _t += 1000 / 60; frame(_t); } window.__skip = false; },
  hud(on) { document.body.classList.toggle('nohud', !on); },
  // relative GPU cost: mean ms to draw the current view (software GL, so compare builds, never quote as fps)
  bench(n = 8) { const gl = renderer.getContext(), px = new Uint8Array(4); renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < n; i++) { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return +((performance.now() - t) / n).toFixed(1); },
  info() { const r = renderer.info; return { calls: r.render.calls, tris: r.render.triangles, tex: r.memory.textures, geo: r.memory.geometries, programs: r.programs.length }; } };
document.head.insertAdjacentHTML('beforeend', '<style>body.nohud > *:not(canvas) { display: none !important; }</style>');
window.requestAnimationFrame = () => 0;
`;
const srv = http.createServer((q, r) => {
  let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
    if (p.endsWith('index.html')) { let t = d.toString(); const m = 'requestAnimationFrame(frame);\n\n</script>'; if (t.split(m).length !== 2) throw new Error('hook marker'); d = Buffer.from(t.replace(m, () => HOOK + '\n</script>')); }
    r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); });
}).listen(0);
const steps = JSON.parse(fs.existsSync(process.argv[2]) ? fs.readFileSync(process.argv[2], 'utf8') : process.argv[2]);
const W = +(process.env.W || 960), H = +(process.env.H || 540);
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 600000,
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', `--window-size=${W},${H}`] });
let bad = 0;
try {
  const pg = await b.newPage(); await pg.setViewport({ width: W, height: H, hasTouch: !!process.env.TOUCH, isMobile: !!process.env.TOUCH });
  pg.on('console', m => { const t = m.text(); if (!/GPU stall|GroupMarker/.test(t)) { console.log('[console]', t.slice(0, 1500)); if (m.type() === 'error') bad++; } });
  pg.on('pageerror', e => { bad++; console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(0, 4).join(' | ')); });
  await pg.goto(`http://localhost:${srv.address().port}/index.html${process.env.QS || ''}`, { waitUntil: 'load' });
  await pg.waitForFunction('window.g', { timeout: 60000 });
  for (const [js, out] of steps) {
    if (js) { try { const r = await pg.evaluate(js); if (r !== undefined && r !== null) console.log('[eval]', JSON.stringify(r)); } catch (e) { bad++; console.log('[evalerror]', e.message.slice(0, 500)); } }
    if (out) { await pg.evaluate('g.run(1)'); await pg.screenshot({ path: out }); console.log('saved', out); }
  }
} finally { await b.close(); srv.close(); }
process.exit(bad ? 1 : 0);
