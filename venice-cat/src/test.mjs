// Plays each district's `solution` with the in-game bot, in a headless browser.
// usage: node test.mjs <id|number|all> [--shots] [--overview] [--log] [--nosolve]
//        [--view=x,z[,y] ...] [--dist=N] [--pitch=DEG] [--lensoff] [--eval='js run before the views']
// --view puts the cat at x,z and takes the game view. --dist is the camera distance for views (game default 40;
// 12 is a close-up). --pitch is degrees down from the horizon (game default 58; 25 shows facades and faces).
// Run `python3 build.py` first (or use ./try.sh for one district). Needs `npm install` once.
// Set CHROME to a Chrome or Chromium binary if it is not at /usr/bin/google-chrome.
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const three = fs.readFileSync(path.join(here, 'node_modules/three/build/three.module.min.js'));
const args = process.argv.slice(2), which = args.find(a => !a.startsWith('--')) || 'all', shots = args.includes('--shots'), overview = args.includes('--overview');
const outDir = process.env.OUT ? path.join(here, process.env.OUT) : path.join(here, '..');
const shotDir = process.env.OUT ? outDir : path.join(here, '.tmp'); fs.mkdirSync(shotDir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
const logs = []; p.on('console', m => { if (!/ReadPixels|GPU stall/.test(m.text())) logs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', e => logs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
await p.route('**/three.module.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await p.goto('file://' + outDir + '/index.html?test');
try { await p.waitForFunction(() => window.VC, null, { timeout: 20000 }); } catch (e) { console.log('GAME DID NOT START'); console.log(logs.join('\n')); await b.close(); process.exit(1); }
await p.evaluate(() => { window.requestAnimationFrame = () => 0; VC.CONFIG.lens.minFps = 0; });
await p.waitForTimeout(300);
const ids = await p.evaluate(() => VC.LEVELS.map(l => l.id));
const todo = which === 'all' ? ids : ids.filter((id, i) => id === which || String(i + 1) === which);
if (!todo.length) { console.log('no such level:', which, 'have', ids); }
let allOk = true;
const frame = async (name) => { await p.evaluate(() => { for (let i = 0; i < 30; i++) VC.update(1 / 60); VC.render(); }); await p.waitForTimeout(200); await p.screenshot({ path: `${shotDir}/${name}.png` }); };
for (const id of todo) {
  const i = ids.indexOf(id); logs.length = 0;
  await p.evaluate(i => VC.loadLevel(i), i);
  if (shots) await frame(`${id}_start`);
  if (overview) {
    // straight-down plan of the whole district, lens off
    await p.evaluate(() => { const L = VC.level, B = L.bounds, c = VC.camera, T3 = VC.THREE; VC.lens.on = false; for (let k = 0; k < 5; k++) VC.update(1 / 60);
      const w = B.x1 - B.x0, d = B.z1 - B.z0, dist = Math.max(w / (2 * Math.tan(8 * Math.PI / 180) * (innerWidth / innerHeight)), d / (2 * Math.tan(8 * Math.PI / 180))) * 1.08;
      c.far = 2000; c.near = 1; c.updateProjectionMatrix(); c.position.set((B.x0 + B.x1) / 2, dist, (B.z0 + B.z1) / 2 + 0.01); c.lookAt((B.x0 + B.x1) / 2, 0, (B.z0 + B.z1) / 2); c.updateMatrixWorld(); VC.render(); });
    await p.waitForTimeout(300); await p.screenshot({ path: `${shotDir}/${id}_plan.png` });
    await p.evaluate(i => { VC.camera.far = 120; VC.camera.near = 18; VC.camera.updateProjectionMatrix(); VC.lens.on = true; VC.loadLevel(i); }, i);
  }
  const stats = await p.evaluate(() => { for (let k = 0; k < 3; k++) VC.update(1 / 60); const I = VC.renderer.info; I.autoReset = false; I.reset(); VC.render(); const s = `${I.render.triangles} triangles, ${I.render.calls} draw calls (both include the shadow pass)`; I.autoReset = true; return s; });
  console.log(`[${id}] render cost at start: ${stats}`);
  const opt = n => { const a = args.find(a => a.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
  if (args.some(a => a.startsWith('--view='))) await p.evaluate(([dist, pitch, lensoff, js]) => {
    if (dist) { VC.CONFIG.cam.dist = +dist; VC.camera.near = Math.max(0.5, +dist * 0.3); VC.camera.updateProjectionMatrix(); }
    if (pitch) { const a = +pitch * Math.PI / 180; VC.camBack.set(0, Math.sin(a), Math.cos(a)); }
    if (lensoff || dist) VC.lens.on = false;
    document.getElementById('card').style.display = 'none';
    if (js) (0, eval)(js);
  }, [opt('dist'), opt('pitch'), args.includes('--lensoff'), opt('eval')]);
  let vi = 0; for (const a of args.filter(a => a.startsWith('--view='))) { const [x, z, y] = a.slice(7).split(',').map(Number); await p.evaluate(([x, z, y]) => { VC.cat.pos.set(x, y || VC.floorAt(x, z, 99), z); VC.cat.state = 'ground'; for (let k = 0; k < 90; k++) VC.update(1 / 60); VC.render(); }, [x, z, y]); await p.waitForTimeout(250); await p.screenshot({ path: `${shotDir}/${id}_view${++vi}.png` }); }
  if (vi) await p.evaluate(i => { VC.CONFIG.cam.dist = 40; VC.camera.near = 18; VC.camera.updateProjectionMatrix(); VC.camBack.set(0, Math.sin(58 * Math.PI / 180), Math.cos(58 * Math.PI / 180)); VC.lens.on = true; VC.loadLevel(i); }, i);
  if (args.includes('--nosolve')) { console.log(`=== ${id}: not played (--nosolve)`); continue; }
  const r = await p.evaluate(() => { try { return VC.runSolution(); } catch (e) { return { ok: false, error: e.message + '\n' + e.stack }; } });
  if (shots) await frame(`${id}_end`);
  allOk = allOk && r.ok;
  console.log(`\n=== ${id}: ${r.ok ? 'SOLVED' : 'NOT SOLVED'}${r.error ? ' ERROR ' + r.error : ''}`);
  if (!r.ok || args.includes('--log')) console.log((r.log || []).join('\n'));
  if (logs.length) console.log('console:\n' + logs.slice(0, 12).join('\n'));
}
await b.close();
process.exit(allOk ? 0 : 2);
