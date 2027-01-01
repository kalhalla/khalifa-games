// ============================================================ GARAGE
// Prize money buys paint for the cars, leathers for the bike and the way in to the night track. Looks only: nothing here makes anybody faster.
// c: the colour, d: the second colour, p: pattern (1 stripes, 2 chequers, 3 flames, 4 two halves)
const PAINTS = [{ n: 'AS IT CAME', s: 0x3CC1C3 }, { n: 'HOT CHILLI', c: 0xd0261a, $: 200 }, { n: 'SCHOOL BUS', c: 0xf2b01e, $: 200 }, { n: 'PICKLE', c: 0x3f8f3a, $: 300 }, { n: 'BRUISE', c: 0x6b35a0, $: 300 }, { n: 'GO FASTER', c: 0x1f55b5, d: 0xf6ead8, p: 1, $: 500 },
  { n: 'UNDERTAKER', c: 0x1b1a20, $: 700 }, { n: 'CUT AND SHUT', c: 0xd0261a, d: 0x35b5b8, p: 4, $: 900 }, { n: 'CHEQUERS', c: 0xf6ead8, d: 0x1b1a20, p: 2, $: 1200 }, { n: 'HOT HEAD', c: 0x1b1a20, d: 0xff6a14, p: 3, $: 1800 }, { n: 'MIDAS', c: 0xe0a21c, d: 0xffe08a, p: 1, $: 3000 }];
const GEAR = [['WHITE', 0], ['BLUE', 200], ['RED', 200], ['YELLOW', 300], ['BLACK', 300], ['GREEN', 400], ['ORANGE', 400], ['PURPLE', 600], ['TURQUOISE', 600], ['GOLD', 3000]].map(([n, p], i) => ({ n, $: p, s: SUITS[i] ? SUITS[i][0] : 0xf6ead8, d: SUITS[i] ? SUITS[i][1] : 0xd6281c }));
if (store.bank === undefined) store.bank = Math.min(3000, ['car', 'rocket', 'bike'].reduce((a, k) => a + (store['best_' + k] | 0), 0));   // money won before there was a garage
store.own = Object.assign({ p: [], s: [], t: [] }, store.own); store.wear = Object.assign({ p: 0, s: 0 }, store.wear);
const shelf = k => k === 'bike' ? ['s', GEAR] : ['p', PAINTS], has = (w, i) => i === 0 || store.own[w].includes(i), lookOf = k => store.wear[shelf(k)[0]] | 0, cash = n => '£' + Math.round(n).toLocaleString('en-GB');
const openTrack = i => has('t', i); let tkPick = openTrack(store.tk | 0) ? store.tk | 0 : 0;
function spend(w, i, n) { if (has(w, i) || store.bank < n) return false; store.bank -= n; store.own[w].push(i); save(); SND.wake(); SND.tone(880, .12, .1, 'triangle'); setTimeout(() => SND.tone(1320, .3, .1, 'triangle'), 90); SND.cheer(.7); buzz(40); return true; }
// What the next bit of prize money is for: the night track first, then the cheapest thing for the ride in use
function goal(k) { for (let i = 1; i < TRACKS.length; i++) if (!has('t', i)) return { n: TRACKS[i].name, $: TRACKS[i].price }; const [w, L] = shelf(k); let g = null; L.forEach((q, i) => { if (!has(w, i) && (!g || q.$ < g.$)) g = { n: q.n + (w === 's' ? ' LEATHERS' : ' PAINT'), $: q.$ }; }); return g; }
const GAR = { on: false, sel: 0, v: null, a: .6, scene: null, cam: null };
// Fetched a moment after the menu appears, so the garage opens with its picture already there
const shedPic = f => { let p = GAR.pic; if (!p) { p = GAR.pic = new Image(); const m = getComputedStyle(document.documentElement).getPropertyValue('--shed').match(/url\(["']?([^"')]+)/); if (m) p.src = m[1]; } if (p.complete && p.naturalWidth) f(p); else p.addEventListener('load', () => f(p), { once: true }); };
setTimeout(() => shedPic(() => {}), 2000);
function garage(v) {
  GAR.on = v; if (!v) { if (GAR.v) unbuild(GAR.v); GAR.v = null; return; }
  if (!GAR.scene) {
    const s = GAR.scene = new THREE.Scene(); s.background = new THREE.Color(0x3a2417); s.add(new THREE.HemisphereLight(0xFFF0E0, 0xB07050, .75)); const l = new THREE.DirectionalLight(0xFFF2DC, .85); l.position.set(4, 9, 6); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); Object.assign(l.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 }); s.add(l);
    shedPic(shed => { const t = GAR.shed = new THREE.Texture(shed); t.encoding = THREE.sRGBEncoding; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; s.background = t; });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: .5 })); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; s.add(f); GAR.cam = new THREE.PerspectiveCamera(34, 1, .5, 100);
  }
  GAR.sel = lookOf(pick); fit();
}
function unbuild(v) { v.g.parent && v.g.parent.remove(v.g); v.own.forEach(g => g.dispose()); v.mat.dispose(); if (v.plate) { v.plate.material.map.dispose(); v.plate.material.dispose(); } if (v.rider) v.rider.material.dispose(); }
function fit() { if (GAR.v) unbuild(GAR.v); const f = { k: pick, hue: 0, no: 76, look: GAR.sel, suit: GAR.sel }; GAR.v = build(f); GAR.scene.add(GAR.v.g); const [w, L] = shelf(pick), q = L[GAR.sel], own = has(w, GAR.sel), worn = lookOf(pick) === GAR.sel;
  $('gName').textContent = q.n; $('gBank').textContent = cash(store.bank); const b = $('gBuy'); b.textContent = worn ? 'FITTED' : own ? 'FIT IT' : store.bank >= q.$ ? 'BUY ' + cash(q.$) : cash(q.$ - store.bank) + ' SHORT'; b.disabled = worn || !own && store.bank < q.$;
  document.querySelectorAll('#gTabs button').forEach(e => { const on = e.dataset.g === pick; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
  const css = i => { const p = L[i], a = '#' + (p.c || p.s).toString(16).padStart(6, '0'), d = '#' + (p.d || p.c || p.s).toString(16).padStart(6, '0'); return w === 's' ? `linear-gradient(${a} 62%,${d} 62%)` : p.p === 2 ? `repeating-conic-gradient(${a} 0 25%,${d} 0 50%) 0 0/14px 14px` : p.p === 1 ? `linear-gradient(${a} 30%,${d} 30% 42%,${a} 42% 58%,${d} 58% 70%,${a} 70%)` : p.p === 3 ? `linear-gradient(100deg,${a} 55%,${d} 60%)` : p.p === 4 ? `linear-gradient(90deg,${a} 50%,${d} 50%)` : a; };
  const old = $('gGrid').scrollTop; $('gGrid').innerHTML = L.map((p, i) => `<button data-i="${i}" class="${i === GAR.sel ? 'on' : ''}" aria-pressed="${i === GAR.sel}"><u style="background:${css(i)}"></u><b>${p.n}</b><i>${lookOf(pick) === i ? 'FITTED' : has(w, i) ? 'YOURS' : cash(p.$)}</i></button>`).join(''); $('gGrid').scrollTop = old;
}
function showroom(dt) {                              // the turntable, with the car in the half of the screen the shelf leaves free
  GAR.a += dt * .7; const c = GAR.cam, w = innerWidth, h = innerHeight, por = h > w, r = $('gShelf').getBoundingClientRect(), fw = por ? w : r.left, fh = por ? r.top : h; c.aspect = w / h; c.fov = 34; const need = Math.max(3.1 / Math.tan(.2967) * h / Math.max(fh, 60) * .62, 3.6 / Math.tan(.2967) * h / Math.max(fw, 60)); const D = Math.max(7, need);
  c.position.set(0, D * .36, D * .93); c.lookAt(0, .55, 0); c.setViewOffset(w, h, por ? 0 : (w - fw) / 2, por ? (h - fh) / 2 - 10 : 0, w, h);
  // the workshop picture covers the free part of the screen; past its edges the last row and column carry on behind the shelf
  const t = GAR.shed; if (t) { const H = por ? fh * 1.16 : h, W = H * 16 / 9, k = Math.max(1, (por ? w : fw) / W), x0 = ((por ? w : fw) - W * k) / 2, y = h / (H * k); t.repeat.set(w / (W * k), y); t.offset.set(-x0 / (W * k), 1 - y); }
  GAR.v.g.rotation.y = GAR.a; if (!window.NODRAW) ren.render(GAR.scene, c);
}
