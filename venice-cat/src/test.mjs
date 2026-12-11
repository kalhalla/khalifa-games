// Plays each district's `solution` with the in-game bot, in a headless browser.
// usage: node test.mjs <id|number|all> [--shots] [--overview] [--log] [--view=x,z ...]
// Run `python3 build.py` first (or use ./try.sh for one district). Needs `npm install` once.
// Set CHROME to a Chrome or Chromium binary if it is not at /usr/bin/google-chrome.
import { chromium } from 'playwright-core';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const three = fs.readFileSync(path.join(here, 'node_modules/three/build/three.module.js'));
const args = process.argv.slice(2), which = args.find(a => !a.startsWith('--')) || 'all', shots = args.includes('--shots'), overview = args.includes('--overview');
const outDir = process.env.OUT ? path.join(here, process.env.OUT) : path.join(here, '..');
const shotDir = process.env.OUT ? outDir : path.join(here, '.tmp'); fs.mkdirSync(shotDir, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
const p = await ctx.newPage();
const logs = []; p.on('console', m => { if (!/ReadPixels|GPU stall/.test(m.text())) logs.push(m.type() + ': ' + m.text()); }); p.on('pageerror', e => logs.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
await p.route('**/three.module.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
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
  let vi = 0; for (const a of args.filter(a => a.startsWith('--view='))) { const [x, z, y] = a.slice(7).split(',').map(Number); await p.evaluate(([x, z, y]) => { VC.cat.pos.set(x, y || VC.floorAt(x, z, 99), z); VC.cat.state = 'ground'; for (let k = 0; k < 90; k++) VC.update(1 / 60); VC.render(); }, [x, z, y]); await p.waitForTimeout(250); await p.screenshot({ path: `${shotDir}/${id}_view${++vi}.png` }); }
  if (vi) await p.evaluate(i => VC.loadLevel(i), i);
  const r = await p.evaluate(() => { try { return VC.runSolution(); } catch (e) { return { ok: false, error: e.message + '\n' + e.stack }; } });
  if (shots) await frame(`${id}_end`);
  allOk = allOk && r.ok;
  console.log(`\n=== ${id}: ${r.ok ? 'SOLVED' : 'NOT SOLVED'}${r.error ? ' ERROR ' + r.error : ''}`);
  if (!r.ok || args.includes('--log')) console.log((r.log || []).join('\n'));
  if (logs.length) console.log('console:\n' + logs.slice(0, 12).join('\n'));
}
await b.close();
process.exit(allOk ? 0 : 2);
