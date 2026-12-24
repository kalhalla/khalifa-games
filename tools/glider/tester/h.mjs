// one Chrome + a tiny server. The page's own loop is stopped; page.js is spliced into the module scope.
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const puppeteer = createRequire('/home/claude/work/tools/package.json')('puppeteer-core');
const HERE = path.dirname(new URL(import.meta.url).pathname);
export async function open(root, { W = 960, H = 540, touch = false, qs = '', edit } = {}) {
  const HOOK = fs.readFileSync(HERE + '/page.js', 'utf8');
  const srv = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (p.endsWith('/')) p += 'index.html';
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; }
      if (p.endsWith('index.html')) { let t = d.toString(); const m = 'requestAnimationFrame(frame);\n\n</script>'; if (t.split(m).length !== 2) throw new Error('hook marker');
        const rb = 'if (Math.abs(pos.x) > 10000 || Math.abs(pos.z) > 10000) {'; if (t.split(rb).length !== 2) throw new Error('rebase marker');
        t = t.replace(rb, 'if (Math.abs(pos.x) > (window.__rb || 10000) || Math.abs(pos.z) > (window.__rb || 10000)) {');
        if (edit) t = edit(t); d = Buffer.from(t.replace(m, () => HOOK + '\n</script>')); }
      r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); r.end(d); });
  }).listen(0);
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 400000,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', `--window-size=${W},${H}`] });
  const pg = await b.newPage(), errors = [];
  await pg.setViewport({ width: W, height: H, hasTouch: touch, isMobile: touch });
  pg.on('console', m => { const t = m.text(); if (m.type() === 'error' || /THREE\.|WebGL.*(error|INVALID)/i.test(t) && !/GPU stall/.test(t)) errors.push(t.slice(0, 300)); });
  pg.on('pageerror', e => errors.push('uncaught: ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
  await pg.goto(`http://localhost:${srv.address().port}/index.html${qs}`, { waitUntil: 'load' });
  await pg.waitForFunction('window.T', { timeout: 90000 });
  return { pg, errors, close: async () => { await b.close(); srv.close(); } };
}
