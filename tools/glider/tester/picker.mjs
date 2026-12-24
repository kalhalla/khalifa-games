// check 6 (site picker, by mouse, keys and touch) and check 1 on a phone (banner + button)
import { open } from './h.mjs'; import { Rows, TMP, label } from './rows.mjs';
const R = new Rows(TMP + 'picker.json'), root = process.argv[2];
const VIEWS = [['desktop', 1280, 720, false], ['portrait', 390, 844, true], ['landscape', 844, 390, true]], MAPS = ['alpine', 'coastal', 'highland'];
for (const [v] of VIEWS) for (const m of MAPS) { R.plan('6 layout ' + v, m); R.plan(v === 'desktop' ? '6 mouse' : '6 touch ' + v, m); }
for (const m of MAPS) for (const c of ['6 number keys', '6 Escape, M and back', '6 air start offered']) if (!(c === '6 air start offered' && m === 'highland')) R.plan(c, m);
R.plan('0 console errors, picker', 'all');
const errs = []; let S = [];
for (const [v, W, H, touch] of VIEWS) {
  const h = await open(root, { W, H, touch, qs: touch ? '?q=low' : '' }), pg = h.pg; S = await pg.evaluate(() => T.sites());
  if (touch) for (const s of S) R.plan('1 start ' + v, label(s));
  // starting a world is slow and not the point here: record what the picker asks for, then really start one per world
  await pg.evaluate(() => { window.calls = []; T.ev('window.__real = startGame, startGame = (...a) => { window.calls.push(a); if (window.__go) window.__real(...a); }'); T.draw(); });
  const box = sel => pg.evaluate(sel => { const e = document.querySelector(sel), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const hit = async sel => { const [x, y] = await box(sel); if (x < 0 || y < 0 || x > W || y > H) throw new Error(sel + ' is off screen at ' + Math.round(x) + ',' + Math.round(y)); await (touch ? pg.touchscreen.tap(x, y) : pg.mouse.click(x, y)); };
  const openW = async m => { await pg.evaluate(() => { if (!T.ev('inMenu')) T.ev('openMenu()'); T.ev('closeSites()'); document.getElementById('menu').scrollTop = 0; }); const id = '#map' + m[0].toUpperCase() + m.slice(1); await pg.evaluate(i => { const e = document.querySelector(i); const r = e.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) e.scrollIntoView({ block: 'center' }); }, id); await hit(id); return pg.evaluate(() => document.body.classList.contains('sites')); };
  const back = () => pg.evaluate(() => { document.getElementById('menu').scrollTop = 0; });
  // a phone player can only reach what fits, or what a finger can really scroll to
  const flick = async up => { const c = await pg.createCDPSession(); await c.send('Input.synthesizeScrollGesture', { x: Math.round(W / 2), y: Math.round(H / 2), yDistance: up ? 600 : -600, gestureSourceType: 'touch', speed: 4000 }); await c.detach(); };
  for (const m of MAPS) {
    const want = S.filter(s => s.map === m), n = want.length + (m === 'highland' ? 0 : 1), keys = [...want.map(s => s.k), ...(m === 'highland' ? [] : [null])];
    await R.run('6 layout ' + v, m, async () => {
      if (!await openW(m)) return [['clicking the world card did not open the picker']]; await back(); await pg.evaluate(() => { T.draw(); }); await pg.screenshot({ path: `${TMP}pick_${v}_${m}.png` });
      const o = await pg.evaluate(() => { const E = [...document.querySelectorAll('.siteCard')], q = e => e.getBoundingClientRect(), b = [], me = document.getElementById('menu'); const all = [...E, document.getElementById('sitesBack'), document.getElementById('sitesTitle'), document.getElementById('menuMute')];
        for (const e of all) for (const f of all) if (e < f || e === f || all.indexOf(e) > all.indexOf(f)) continue; else { const a = q(e), c = q(f); if (a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1) b.push((e.id || e.textContent) + ' overlaps ' + (f.id || f.textContent)); }
        for (const e of E) { const r = q(e); if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) b.push('text overflows card ' + e.querySelector('b').textContent); for (const c of e.children) { const s = q(c); if (s.left < r.left || s.right > r.right + 1 || s.bottom > r.bottom + 1 || c.scrollWidth > c.clientWidth + 1 && c.clientWidth) b.push('clipped "' + c.textContent.slice(0, 30) + '"'); if (c.textContent && parseFloat(getComputedStyle(c).fontSize) < 10) b.push('text under 10 px'); } if (r.left < 0 || r.right > innerWidth) b.push('card off the side'); }
        const off = [...E, document.getElementById('sitesBack')].filter(e => { const r = q(e); return r.top < -1 || r.bottom > innerHeight + 1; }).map(e => (e.querySelector('b') || e).textContent.trim());
        return { b: [...new Set(b)], n: E.length, off, over: me.scrollHeight - me.clientHeight, small: E.some(e => q(e).height < 44) }; });
      const b = o.b; if (o.n !== n) b.push(`${o.n} cards for ${n} choices`); if (o.small) b.push('card under 44 px high');
      if (o.off.length) { let ok = !touch; if (touch) { await flick(false); ok = await pg.evaluate(() => document.getElementById('menu').scrollTop > 5); await pg.screenshot({ path: `${TMP}pick_${v}_${m}_scrolled.png` }); await back(); } if (!ok) b.push(`below the screen and a finger cannot scroll there: ${o.off.join(', ')}`); }
      return [b, `${o.n} cards` + (o.off.length ? ', scrolls to ' + o.off.join(', ') : ', all on screen')];
    });
    await R.run(v === 'desktop' ? '6 mouse' : '6 touch ' + v, m, async () => { const b = []; for (let i = 0; i < keys.length; i++) { await openW(m); await pg.evaluate(i => { window.calls.length = 0; if (!('ontouchstart' in window)) document.querySelectorAll('.siteCard')[i].scrollIntoView({ block: 'center' }); }, i); try { await hit(`.siteCard[data-i="${i}"]`); } catch (e) { b.push(e.message); continue; } await new Promise(r => setTimeout(r, 30)); const c = await pg.evaluate(() => window.calls.map(q => q.map(x => x === undefined ? 'undefined' : x))); if (c.length !== 1 || c[0][0] !== m || c[0][3] !== keys[i]) b.push(`card ${i + 1} started ${JSON.stringify(c)}, wanted ${m} ${keys[i]}`); } return [b, keys.length + ' cards start the right site']; });
    if (v === 'desktop') {
      await R.run('6 number keys', m, async () => { const b = []; if (keys.length > 9) b.push('more than nine choices: no key for the rest'); for (let i = 0; i <= Math.min(8, keys.length); i++) { await pg.evaluate(() => { T.ev('inMenu') || T.ev('openMenu()'); T.ev('closeSites()'); window.calls.length = 0; }); await pg.keyboard.press(String(2 + MAPS.indexOf(m))); if (!await pg.evaluate(() => document.body.classList.contains('sites'))) { b.push('world key did not open the picker'); break; } await pg.keyboard.press(String(i + 1)); const c = await pg.evaluate(() => window.calls.slice()); if (i < keys.length ? c.length !== 1 || c[0][0] !== m || (c[0][3] ?? null) !== keys[i] : c.length) b.push(`key ${i + 1} started ${JSON.stringify(c)}`); } return [b, `1-${keys.length} start the right site, ${keys.length + 1} does nothing`]; });
      await R.run('6 Escape, M and back', m, async () => { const b = []; for (const w of ['Escape', 'KeyM', 'back']) { await openW(m); w === 'back' ? await hit('#sitesBack') : await pg.keyboard.press(w); const o = await pg.evaluate(() => ({ s: document.body.classList.contains('sites'), c: T.vis('menuCards') && T.vis('mapAlpine'), menu: T.ev('inMenu') })); if (o.s || !o.c || !o.menu) b.push(w + ' did not return to the worlds'); } return [b, 'all three']; });
      if (m !== 'highland') await R.run('6 air start offered', m, async () => { await openW(m); const o = await pg.evaluate(() => { const c = [...document.querySelectorAll('.siteCard')].filter(e => /AIR START/i.test(e.textContent)); if (!c.length) return null; window.__go = true; c[0].click(); T.frames(3); window.__go = false; return { l: !!T.launch, h: T.ev('pos').y, v: T.ev('vel').length(), menu: T.ev('inMenu') }; }); return [!o ? ['no AIR START card'] : o.l || o.menu || o.v < 25 ? ['did not start in the air ' + JSON.stringify(o)] : [], o && `flying at ${Math.round(o.h)} m`]; });
    }
  }
  if (touch) for (const s of S) await R.run('1 start ' + v, label(s), async () => {
    await pg.evaluate((m, k) => { T.ev('window.__go = true'); T.start(m, k); T.frames(30); T.draw(); window.__go = false; }, s.map, s.k); if (v === 'portrait') await pg.screenshot({ path: `${TMP}touch_${s.map}_${s.id}.png` });
    const o = await pg.evaluate(() => ({ ui: T.ui(), a: T.overlaps('btnLaunch'), b: T.overlaps('objective'), r: T.rect(document.getElementById('btnLaunch')) })), b = [];
    if (!o.ui.btnOn || o.ui.btn !== 'LAUNCH') b.push('button ' + (o.ui.btnOn ? o.ui.btn : 'hidden')); if (/SPACE/i.test(o.ui.banner) || !/tap|LAUNCH/i.test(o.ui.banner)) b.push(`phone banner "${o.ui.banner}"`); if (o.a.length) b.push('button overlaps ' + o.a); if (o.b.length) b.push('banner overlaps ' + o.b);
    if (o.ui.btnOn) { await hit('#btnLaunch'); await new Promise(r => setTimeout(r, 30)); if (!await pg.evaluate(() => { T.frames(3); return !T.launch || T.launch.phase !== 'ready'; })) b.push('tapping LAUNCH does nothing'); }
    return [b, `"${o.ui.banner}", tap launches`]; });
  errs.push(...h.errors); await h.close();
}
R.set('0 console errors, picker', 'all', !errs.length, errs.slice(0, 3).join(' | ') || 'none'); R.save(true);
