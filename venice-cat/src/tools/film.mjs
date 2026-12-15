// Films the in-game bot playing one district, from the game canvas, at 30 fps. For the weekly marketing loop (see the
// project doc claude/WEEKLY_LOOP.md). Run from venice-cat/src after `npm install`:
//   node tools/film.mjs <built index.html> <outDir> [district number, default 1] [width] [height]
// Writes outDir/00000.jpg ... Each frame is the canvas only: no HUD, no speech bubbles.
// It hooks the bot loop by patching a copy of the page, so it works on any build that has runSolution (v0.4 onwards).
import { chromium } from 'playwright-core';
import fs from 'fs'; import path from 'path'; import os from 'os';
const [src, out, lvl = '1', W = '540', H = '960'] = process.argv.slice(2);
if (!src || !out) { console.log('usage: node tools/film.mjs <index.html> <outDir> [district] [width] [height]'); process.exit(1); }
let s = fs.readFileSync(src, 'utf8');
const a = 'headless = true; ptr.bot = true;', b = 'while (n-- > 0) { update(1 / 60); if (until';
if (!s.includes(a) || !s.includes(b)) { console.log('this build has no bot loop to hook'); process.exit(1); }
s = s.replace(a, 'headless = !window.__film; ptr.bot = true;').replace(b, 'while (n-- > 0) { update(1 / 60); if (window.__film) window.__film(); if (until');
const tmp = path.join(os.tmpdir(), 'vc_film_' + process.pid + '.html'); fs.writeFileSync(tmp, s);
const three = fs.readFileSync(new URL('../node_modules/three/build/three.module.min.js', import.meta.url), 'utf8');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const br = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
const p = await (await br.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1 })).newPage();
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.route('**/three.module.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await p.goto('file://' + tmp + '?test'); await p.waitForFunction(() => window.VC, null, { timeout: 30000 });
await p.evaluate(() => { window.requestAnimationFrame = () => 0; VC.CONFIG.lens.minFps = 0; if (VC.setQuality) VC.setQuality(2); });
await p.evaluate(i => VC.loadLevel(i), +lvl - 1);
const r = await p.evaluate(() => {
  window.__frames = []; let k = 0; const cv = VC.renderer.domElement;
  window.__film = () => { if (k++ % 2) return; VC.render(); window.__frames.push(cv.toDataURL('image/jpeg', 0.92)); };
  for (let i = 0; i < 45; i++) window.__film();          // a moment of the scene before the cat moves
  const res = VC.runSolution(); return { ok: res.ok, n: window.__frames.length };
});
for (let i = 0; i < r.n; i += 40) {
  const chunk = await p.evaluate(([x, z]) => window.__frames.slice(x, z), [i, i + 40]);
  chunk.forEach((d, j) => fs.writeFileSync(path.join(out, String(i + j).padStart(5, '0') + '.jpg'), Buffer.from(d.split(',')[1], 'base64')));
}
console.log(`${r.n} frames (${(r.n / 30).toFixed(1)} s), bot ${r.ok ? 'won' : 'FAILED'}`); await br.close(); fs.rmSync(tmp);
