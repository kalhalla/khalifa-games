// THE APP. Screens: title > yard (build) > send, and link > pick (army) > play > result, and result link > replay > revenge.
var G = {
    s: null, mode: 'title', d: null, // d: the battle in hand { by, base, practice, self, revenge }
    base: store.get('base', []), army: store.get('army', {}), name: store.get('name', ''),
    sel: new Set(), one: -1, plan: null, tab: 'works', ops: [], sets: [], clock: 0, acc: 0, pings: [], barks: [], alarms: [],
    speed: 1, follow: !0, look: [0, 0], box: !1, keys: new Set(), art: {},
  },
  HOME = location.protocol === 'file:' ? 'https://khalifa.games/mars-wars-base/' : location.origin + location.pathname,
  t0 = (n) => round5(n).toLocaleString('en-GB'),
  mmss = (s) => `${floor9(s / 60)}:${String(floor9(s % 60)).padStart(2, '0')}`,
  thing = (k) => WORKS[k] || UNITS[k],
  mySide = () => (G.flip ? 1 : 0),
  heldEv = [],
  // the page's counter arrives after this script, so keep early events until it does
  ev = (n, d) => { heldEv.push([n, d]); flushEv(); },
  flushEv = () => { if (window.kgEvent) for (let [n, d] of heldEv.splice(0)) try { window.kgEvent(n, d); } catch {} };
if (badBase(G.base)) G.base = [];
setInterval(flushEv, 1500);

function say(text, kind = '', secs = 4) {
  let box = $('#say');
  if ([...box.children].some((p2) => p2.textContent === text && !p2.classList.contains('out'))) return;
  let p = document.createElement('p');
  for (p.textContent = text, p.className = kind, box.append(p); box.children.length > 3;) box.firstChild.remove();
  (setTimeout(() => p.classList.add('out'), secs * 1e3), setTimeout(() => p.remove(), secs * 1e3 + 500));
}
function sheet(html) { $('#sheet>div').innerHTML = html; $('#sheet>div').scrollTop = 0; $('#sheet').hidden = !1; }
function closeSheet() { document.activeElement?.blur?.(); $('#sheet').hidden = !0; }
var btn = (a, t, go) => `<button data-s="${a}"${go ? ' class="go"' : ''}>${t}</button>`;

// ---------------------------------------------------------------- moving between screens
function enter(mode, s) {
  let fresh = !view.has;
  view.has = 1;
  G.mode = mode;
  G.s = s;
  G.sel.clear(); G.one = -1; G.plan = null; G.box = !1; G.speed = 1; G.pings = []; G.barks = []; G.alarms = []; G.acc = 0; G.endT = 0; G.mapN = 0;
  view.setGhost(null);
  view.flip = G.flip;
  view.setMatch(s, !fresh);
  view.lens = mode === 'title';
  $('#title').hidden = mode !== 'title';
  $('#hud').hidden = mode === 'title';
  $('#place').hidden = !0;
  $('#say').textContent = '';
  closeSheet();
  if (mode !== 'title') { dock(); sizeMap(); }
}
function demo() {
  G.flip = 0;
  let s = makeWar({ seed: floor9(Math.random() * 1e6), base: READY[floor9(Math.random() * 3)].base, army: ARMIES[floor9(Math.random() * 3)].army });
  G.auto = foreman(s);
  for (let i = 0; i < 20 * 17; i++) { let o = G.auto(); o && carry(s, o); step(s); }
  s.events.length = 0;
  G.look = heart(s);
  enter('title', s);
  view.jump(...titleAim(), view.portrait ? 120 : 100);
  $('#build').textContent = G.base.length ? 'Your base' : 'Build a base';
}
// where the fighting is
function heart(s) {
  let x = 0, y = 0, n = 0;
  for (let u of s.units) if (u.alive && u.target && u.kick < 3) { x += u.x; y += u.y; n++; }
  if (n) return [x / n, y / n];
  for (let u of s.units) if (u.alive && u.team === 0) { x += u.x; y += u.y; n++; }
  return n ? [x / n, y / n] : [50, 0];
}
var titleAim = () => (view.portrait ? [G.look[0] - 6, G.look[1]] : [G.look[0] - 14, G.look[1] + 14]);

// --- building
function yard(cam = !0) {
  G.flip = 0;
  enter('yard', makeYard(G.base));
  cam && view.jump(view.portrait ? 26 : 40, 0, view.portrait ? 200 : 140);
  ev('build_open');
  G.base.length || say(`Spend 3,000 tonnes. The attack comes from ${view.portrait ? 'below' : 'the left'}`, '', 7);
}
function keep() { store.set('base', G.base); }
function redraw() {
  let s = makeYard(G.base);
  G.s = s;
  view.setMatch(s, !0);
  G.sel.clear();
  if (G.one >= 0) for (let q of s.derived[G.one]) G.sel.add(q.id);
  dock();
}
var left = () => BUDGET - baseCost(G.base);
function startPlan(k, from) {
  let s = G.s, p = from || null;
  if (!p) {
    let c = [max13(ZONE + 14, min13(100, view.aimAt.x)), max13(-58, min13(58, view.aimAt.y))];
    G.lastAt && ([c[0], c[1]] = G.lastAt);
    find: for (let r2 = 0; r2 < 120; r2 += 3)
      for (let i = 0; i < max13(1, r2); i++) {
        let a = (i / max13(1, r2)) * 2 * PI11, x = round5(c[0] + cos12(a) * r2), y = round5(c[1] + sin12(a) * r2);
        for (let rot of WORKS[k] ? [G.lastRot || 0, (G.lastRot || 0) ^ 1] : [0]) if (!canBase(s, G.base, k, x, y, rot)) { p = { k, x, y, rot, hold: 0 }; break find; }
      }
    p ||= { k, x: 50, y: 30, rot: 0, hold: 0 };
  }
  G.plan = { ...p, id: k, was: from || null };
  G.one = -1;
  G.sel.clear();
  if (UNITS[k]) { G.ghost = raise(s, 0, G.plan); for (let u of G.ghost) G.sel.add(u.id); }
  $('#place').hidden = !1;
  $('#place [data-p=no]').textContent = from ? 'Cancel' : 'Done';
  $('#place [data-p=turn]').hidden = !WORKS[k];
  squad();
  if (abs10(view.aimAt.x - p.x) > view.aimAt.d * 0.22 || abs10(view.aimAt.y - p.y) > view.aimAt.d * 0.16) ((view.aimAt.x = p.x - (view.portrait ? 14 : 0)), (view.aimAt.y = p.y));
  showPlan();
}
function showPlan() {
  let P2 = G.plan;
  if (!P2) return;
  P2.x = round5(max13(ZONE, min13(106, P2.x)));
  P2.y = round5(max13(-67, min13(67, P2.y)));
  let K2 = thing(P2.k), why = canBase(G.s, G.base, P2.k, P2.x, P2.y, P2.rot);
  if (!why && left() < costOf(P2.k)) why = `Needs ${costOf(P2.k)} t. You have ${t0(left())} t`;
  P2.bad = why;
  if (WORKS[P2.k]) view.setGhost(P2.k, P2.x, P2.y, P2.rot * 90, !!why);
  else G.ghost.forEach((u, i) => { u.x = u.px = P2.x + (G.ghost.length > 1 ? [-1.1, 0.9, -1.1][i] : 0); u.y = u.py = P2.y + (G.ghost.length > 1 ? (i - 1) * 2 : 0); });
  let h = `<b>${K2.name}, ${costOf(P2.k)} t</b>${esc(why || K2.blurb)}`;
  if (P2.h !== h) { P2.h = h; $('#place p').innerHTML = h; $('#place p').classList.toggle('bad', !!why); $('#place .go').disabled = !!why; }
}
function dropGhost() {
  if (G.plan && UNITS[G.plan.k]) { let ids = G.ghost.map((u) => u.id); G.s.units = G.s.units.filter((u) => !ids.includes(u.id)); }
  view.setGhost(null);
  G.plan = null;
  G.sel.clear();
  $('#place').hidden = !0;
}
function endPlan() {
  let w = G.plan?.was;
  dropGhost();
  if (w) { G.base.push(w); keep(); redraw(); } else dock();
}
function doPlan() {
  let q = G.plan;
  if (!q || q.bad) return snd.play('no');
  let b = { k: q.k, x: q.x, y: q.y, rot: q.rot, hold: q.hold };
  dropGhost();
  G.base.push(b);
  G.lastAt = [b.x, b.y];
  G.lastRot = b.rot;
  keep();
  redraw();
  snd.play('place');
  // most bases want several of the same: offer the next one straight away
  !q.was && left() >= costOf(b.k) ? startPlan(b.k) : say(q.was ? 'Moved' : `${thing(b.k).name} placed`, 'good', 2);
}
var turn2 = () => { if (G.plan && WORKS[G.plan.k]) { G.plan.rot = (G.plan.rot + 1) % 4; snd.play('ui'); showPlan(); } };
function pickPiece(i) {
  G.one = i;
  G.sel.clear();
  if (i >= 0) { for (let q of G.s.derived[i]) G.sel.add(q.id); snd.play('sel', 0.9); }
  squad();
}
function fillYard() {
  G.fill = ((G.fill ?? -1) + 1) % READY.length;
  G.base = READY[G.fill].base.map((b) => ({ ...b }));
  G.one = -1;
  keep();
  redraw();
  snd.play('done');
  say(`${READY[G.fill].name}. ${READY[G.fill].note} Move, remove or add`, 'good', 5);
}

// --- choosing an army
function brief(d) {
  G.d = d;
  G.flip = 0;
  if (armyCost(G.army) > BUDGET) G.army = {};
  enter('pick', makeWar({ seed: 1, base: d.base, army: G.army }));
  view.jump(view.portrait ? 8 : 0, 0, view.portrait ? 240 : 185);
  sheet(`<h2>${d.self ? 'Your own base' : d.practice ? esc(d.by) : esc(d.by) + '&rsquo;s base'}</h2><p>${d.practice ? esc(d.note) + ' ' : ''}Bring down the Keystone within five minutes. You have ${t0(BUDGET)} tonnes to spend on an army, the same as the base cost.</p><p>Look the base over first. Tap a building to see what it does. A dust storm at 1:40 cuts its solar power, and its guns slow down with it.</p>${btn('shut', 'Choose your army', 1)}${btn('how', 'How to play')}`);
}
function redeploy() {
  store.set('army', G.army);
  let keepSel = [...G.sel];
  G.s = makeWar({ seed: 1, base: G.d.base, army: G.army });
  view.setMatch(G.s, !0);
  G.sel = new Set(keepSel.filter((i) => G.s.byId.get(i)?.team === 1));
  dock();
}
function addKind(k, n) {
  let c = costOf(k);
  if (n > 0 && armyCost(G.army) + c > BUDGET) return (snd.play('no'), say(`${UNITS[k].name}: ${c} t. You have ${t0(BUDGET - armyCost(G.army))} t left`, 'bad', 2.5));
  G.army[k] = max13(0, (G.army[k] || 0) + n);
  G.army[k] || delete G.army[k];
  snd.play('ui');
  n > 0 && G.army[k] === 1 && say(`${UNITS[k].name}: ${UNITS[k].blurb}`, '', 4);
  redeploy();
}
function attack() {
  if (!armySize(G.army)) return (snd.play('no'), say('Pick some units first', 'bad', 2));
  let d = G.d;
  d.army = { ...G.army };
  d.seed = 1 + floor9(Math.random() * 16777214);
  d.key = packBase({ by: d.by, base: d.base }).slice(-10);
  let tries = store.get('tries', {});
  d.go = tries[d.key] = (tries[d.key] || 0) + 1;
  store.set('tries', Object.fromEntries(Object.entries(tries).slice(-40)));
  G.ops = []; G.sets = [];
  enter('play', makeWar(d));
  view.jump(view.portrait ? -62 : -58, 0, view.portrait ? 165 : 120);
  snd.play('go');
  ev('battle_start', d.self ? 'self' : d.practice ? 'practice' : d.revenge ? 'revenge' : 'friend');
  say('Tap All army, then tap where they should go', '', 6);
}
// Every order goes through here: tidied to what a link can hold, written down, then carried out
function issue(o) {
  let s = G.s;
  if (s.over || s.team) return;
  o.t = s.tick;
  let live = s.landed.filter((i) => s.byId.get(i)?.alive),
    ids = o.c === 'wits' ? [] : live.filter((i) => G.sel.has(i)), key = ids.join();
  if (o.c !== 'wits' && !ids.length) return;
  // the same group with a few since lost is still the same group
  o.ids = G.sets.find((q) => q.filter((i) => s.byId.get(i)?.alive).join() === key) || (G.sets.push(ids), ids);
  if (o.x != null) ((o.x = round5(max13(-106, min13(106, o.x)))), (o.y = round5(max13(-66, min13(66, o.y)))));
  G.ops.push(o);
  carry(s, o);
}

// --- watching
function watch(d, flip) {
  G.d = d;
  G.flip = flip ? 1 : 0;
  G.at = 0; G.speed = 1; G.follow = !0; G.halted = !1;
  enter('replay', makeWar(d));
  G.look = heart(G.s);
  view.jump(G.look[0] + 20, G.look[1], view.portrait ? 170 : 125);
  ev('replay', flip ? 'defender' : 'own');
  say(flip ? `${d.from} attacks. You are teal` : 'Your attack, again', '', 4);
}

// ---------------------------------------------------------------- the dock
function dock() {
  let n = $('nav'), c = $('#cards'), m = G.mode, h = '';
  if (m === 'yard') h = `<button data-tab="works"${G.tab === 'works' ? ' class="on"' : ''}>Buildings</button><button data-tab="units"${G.tab === 'units' ? ' class="on"' : ''}>Units</button><span></span><button data-n="test">Try it</button><button data-n="send" class="go">Send</button>`;
  else if (m === 'pick') h = `<button data-n="fill">Fill for me</button><button data-n="clear">Clear</button><span></span><button data-n="attack" class="go">Attack</button>`;
  else if (m === 'play') h = `<button data-n="all">All army</button><button data-n="box" id="box">Box</button><span></span><button data-n="foe">Keystone</button>`;
  else if (m === 'replay') h = `<button data-n="stop">Pause</button><button data-n="fast">Speed &times;1</button><button data-n="follow">Follow</button><span></span><button data-n="done" class="go">Skip</button>`;
  if (n.dataset.h !== h) ((n.dataset.h = h), (n.innerHTML = h));
  let L = m === 'yard' ? (G.tab === 'works' ? RAISE : FIELDED) : m === 'pick' ? FIELDED : m === 'play' ? FIELDED.filter((k) => G.d.army[k]) : [],
    key = m + L.join();
  c.classList.toggle('none', !L.length);
  if (c.dataset.t !== key) {
    c.dataset.t = key;
    c.scrollLeft = 0;
    c.innerHTML = L.map((k) => `<button class="card" data-id="${k}"><img alt="" src="${G.art[k] || ''}"><span class="n">${thing(k).name}<span class="c"></span></span><span class="q" hidden></span>${m === 'pick' ? '<span class="x" hidden><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="#fff" stroke-width="3.4"/></svg></span>' : ''}</button>`).join('');
  }
  deal();
  squad(!0);
}
function deal() {
  let m = G.mode;
  if (m !== 'yard' && m !== 'pick' && m !== 'play') return;
  let spare = m === 'yard' ? left() : BUDGET - armyCost(G.army), own = {}, on = {};
  if (m === 'play') for (let u of G.s.units) u.alive && u.team === 0 && ((own[u.kind] = (own[u.kind] || 0) + 1), G.sel.has(u.id) && (on[u.kind] = (on[u.kind] || 0) + 1));
  for (let c of $('#cards').children) {
    let k = c.dataset.id, n = m === 'yard' ? G.base.filter((b) => b.k === k).length : m === 'pick' ? G.army[k] || 0 : own[k] || 0,
      q = c.querySelector('.q'), x = c.querySelector('.x'),
      t = m === 'play' ? (n ? (on[k] ? on[k] + ' picked' : 'Tap to pick') : 'All lost') : costOf(k) + ' t', C2 = c.querySelector('.c');
    C2.textContent !== t && (C2.textContent = t);
    q.hidden = !n;
    x && (x.hidden = !n);
    n && q.textContent !== String(n) && (q.textContent = n);
    c.classList.toggle('poor', m !== 'play' && spare < costOf(k));
    c.classList.toggle('lock', m === 'play' && !n);
    c.classList.toggle('on', !!on[k] && on[k] === n);
  }
}
var many = (k, v) => UNITS[k].name + (v < 2 || k === 'marine' ? '' : k === 'mantis' ? 'es' : 's'),
  DOING = { guard: 'Defending', aid: 'Gone to help a fight nearby', mend: 'Mending the wounded', heal: 'Off for repairs, then back' },
  doing = (us) => { let k = us[0]?.job?.k; return k && us.every((u) => u.job?.k === k) ? DOING[k] || '' : ''; },
  squadKey = '';
function squad(force) {
  let el = $('#squad'), s = G.s, h = '';
  if (G.mode === 'yard' && !G.plan) {
    let b = G.base[G.one];
    if (b) {
      let K2 = thing(b.k);
      h = `<div class="who"><b>${K2.name}</b><span>${UNITS[b.k] ? (b.hold ? 'Stays at its post, whatever happens' : 'Goes to help when something is hit') : K2.blurb}</span></div>` +
        (UNITS[b.k] ? `<button data-c="hold" class="${b.hold ? 'on' : ''}">Stay put</button>` : '') + '<button data-c="move">Move</button><button data-c="gone">Remove</button>';
    } else if (!G.base.length) h = '<div class="who"><b>Empty ground</b><span>Tap a card below, or start from a ready-made base</span></div><button data-c="fill">Fill for me</button>';
  } else if (G.mode === 'pick') {
    let w = s.byId.get([...G.sel][0]);
    if (w) h = `<div class="who"><b>${w.K.name}</b><span>${w.K.blurb}</span></div>`;
  } else if (G.mode === 'play') {
    for (let i of [...G.sel]) s.byId.get(i)?.alive || G.sel.delete(i);
    let us = [...G.sel].map((i) => s.byId.get(i)), cnt = {};
    for (let u of us) cnt[u.kind] = (cnt[u.kind] || 0) + 1;
    let names = Object.entries(cnt).sort((a, b) => b[1] - a[1]), one2 = names.length === 1;
    if (us.length)
      h = `<div class="who"><b>${one2 ? UNITS[names[0][0]].name + (us.length > 1 ? ' &times; ' + us.length : '') : us.length + ' picked'}</b><span>${one2 ? doing(us) || UNITS[names[0][0]].blurb : names.slice(0, 3).map(([k, v]) => v + ' ' + many(k, v)).join(', ')}</span></div><button data-c="halt" class="${us.every((u) => u.hold) ? 'on' : ''}">Hold</button><button data-c="back">Fall back</button><button data-c="none" aria-label="Let go"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15" stroke="#24161c" stroke-width="3.4"/></svg></button>`;
  }
  if (h !== squadKey || force) ((squadKey = h), el.innerHTML !== h && (el.innerHTML = h));
}
$('#squad').addEventListener('click', (e) => {
  let c = e.target.closest('[data-c]')?.dataset.c;
  c && act(c);
});
function act(c) {
  let s = G.s;
  if (G.mode === 'yard') {
    let b = G.base[G.one];
    if (c === 'fill') return fillYard();
    if (!b) return;
    snd.play('ui');
    if (c === 'hold') { b.hold = b.hold ? 0 : 1; keep(); redraw(); }
    else if (c === 'gone') { G.base.splice(G.one, 1); G.one = -1; keep(); redraw(); say(`${thing(b.k).name} removed. ${costOf(b.k)} t back`, '', 2); }
    else if (c === 'move') { G.base.splice(G.one, 1); G.one = -1; redraw(); startPlan(b.k, b); }
    return;
  }
  if (G.mode !== 'play') return;
  let us = [...G.sel].map((i) => s.byId.get(i)).filter(Boolean);
  if (c === 'halt') {
    let off = us.length && us.every((u) => u.hold);
    issue({ c: off ? 'free' : 'halt' });
    say(off ? 'Free to act' : 'Holding. They stay put', '', 2);
    snd.play('ui');
  } else if (c === 'back') { let [x, y] = s.P.hq[0]; issue({ c: 'go', x: x + 14, y }); snd.play('move'); say('Falling back', '', 2); }
  else if (c === 'none') G.sel.clear();
  squad(!0);
}
$('nav').addEventListener('click', (e) => {
  let b = e.target.closest('button'), n = b?.dataset.n;
  if (!b) return;
  snd.unlock();
  if (b.dataset.tab) { G.plan && endPlan(); G.tab = b.dataset.tab; snd.play('ui'); return dock(); }
  if (n === 'send') { snd.play('ui'); offer(); }
  else if (n === 'test') { if (!G.base.length) return say('Build something first', 'bad', 2); snd.play('ui'); brief({ by: G.name || 'You', base: G.base.map((q) => ({ ...q })), self: 1 }); }
  else if (n === 'fill') { G.pre = ((G.pre ?? -1) + 1) % ARMIES.length; G.army = { ...ARMIES[G.pre].army }; snd.play('done'); redeploy(); say(`${ARMIES[G.pre].name}. Tap again for another`, 'good', 3); }
  else if (n === 'clear') { G.army = {}; snd.play('ui'); redeploy(); }
  else if (n === 'attack') attack();
  else if (n === 'all') {
    let a = G.s.units.filter((u) => u.alive && u.team === 0), all = a.length && a.every((u) => G.sel.has(u.id));
    choose(a.map((u) => u.id));
    if (all) ((view.aimAt.x = a.reduce((q, u) => q + u.x, 0) / a.length + 10), (view.aimAt.y = a.reduce((q, u) => q + u.y, 0) / a.length));
  } else if (n === 'box') { setBox(!G.box); snd.play('ui'); G.box && say('Drag a box round your units', '', 2.5); }
  else if (n === 'foe') { let [x, y] = G.s.P.hq[1]; ((view.aimAt.x = x - 8), (view.aimAt.y = y), snd.play('ui')); }
  else if (n === 'stop') { G.halted = !G.halted; b.textContent = G.halted ? 'Play' : 'Pause'; snd.play('ui'); }
  else if (n === 'fast') { G.speed = G.speed === 4 ? 1 : G.speed * 2; b.innerHTML = 'Speed &times;' + G.speed; snd.play('ui'); }
  else if (n === 'follow') { G.follow = !0; snd.play('ui'); }
  else if (n === 'done') after();
});
$('#cards').addEventListener('click', (e) => {
  let c = e.target.closest('.card'), k = c?.dataset.id;
  if (!k) return;
  snd.unlock();
  if (G.mode === 'pick') return addKind(k, e.target.closest('.x') ? -1 : 1);
  if (G.mode === 'play') return choose(G.s.units.filter((u) => u.alive && u.team === 0 && u.kind === k).map((u) => u.id));
  if (G.mode !== 'yard') return;
  if (left() < costOf(k)) return (snd.play('no'), say(`${thing(k).name} needs ${costOf(k)} t. You have ${t0(left())} t`, 'bad', 2.5));
  G.plan && endPlan();
  snd.play('ui');
  startPlan(k);
});
$('#cards').addEventListener('wheel', (e) => { $('#cards').scrollLeft += e.deltaY + e.deltaX; }, { passive: !0 });
$('#place').addEventListener('click', (e) => {
  let p = e.target.dataset?.p;
  p === 'no' ? (snd.play('ui'), endPlan()) : p === 'turn' ? turn2() : p === 'yes' && doPlan();
});

// ---------------------------------------------------------------- touch on the field
function choose(ids, add) {
  add || G.sel.clear();
  for (let i of ids) G.sel.add(i);
  (ids.length && snd.play('sel', 0.8 + Math.random() * 0.5), squad(), deal());
}
function under(x, y, team, slack = G.touch ? 2.6 : 1) {
  let k = view.look.d / 130, b = null, d = 1e9;
  for (let u of G.s.units) {
    if (!u.alive || u.team !== team) continue;
    let lift = (u.K.air || 0) * 0.62 + u.K.h * 0.3,
      q = hypot10(u.x + (view.portrait ? lift : 0) - x, u.y - y) - u.K.r - slack * k - (u.K.squad ? 0.7 : 0);
    q < 0 && q < d && ((d = q), (b = u));
  }
  if (b) return b;
  for (let w of G.s.works) if (w.alive && w.team === team) for (let [a, c, r2] of w.c) if (hypot10(a - x, c - y) < r2 + 1) return w;
  return null;
}
function command(x, y, go) {
  let e = under(x, y, 1);
  if (e) {
    issue({ c: 'hit', id: e.id });
    (snd.play('attack', 0.8 + Math.random() * 0.4), G.pings.push({ x: e.x, y: e.y, t: G.clock, c: 16732726 }));
    return;
  }
  issue({ c: go ? 'go' : 'push', x, y });
  (snd.play('move', 0.85 + Math.random() * 0.4), G.pings.push({ x, y, t: G.clock, c: go ? 10479871 : 16774108 }));
}
var squadOf = (u) => (u.K.squad ? G.s.units.filter((o) => o.alive && o.team === u.team && o.K.squad && hypot10(o.x - u.x, o.y - u.y) < 9).map((o) => o.id) : [u.id]),
  seenOn = (u) => { let [a, b] = view.screen(u.x, u.y); return a > 0 && b > 0 && a < view.w && b < view.h; };
function tap(px, py, dbl, mouse) {
  let p = view.pick(px, py), s = G.s;
  if (!p) return;
  let [x, y] = p;
  if (G.mode === 'yard') {
    if (G.plan) { ((G.plan.x = x), (G.plan.y = y), showPlan()); return; }
    let o = under(x, y, 0), i = o ? s.derived.findIndex((L) => L.includes(o)) : -1;
    o && i < 0 && say('Your Keystone. If it falls, the base falls', '', 3);
    return pickPiece(i);
  }
  if (G.mode === 'pick') {
    let o = under(x, y, 1);
    G.sel.clear();
    if (o) { G.sel.add(o.id); snd.play('sel'); }
    return squad();
  }
  if (G.mode !== 'play') return;
  let has = G.sel.size, o = under(x, y, 0, has ? -0.25 : void 0);
  if (o?.u && (!has || dbl || mouse || !G.sel.has(o.id))) return choose(dbl ? s.units.filter((u) => u.alive && u.team === 0 && u.kind === o.kind && seenOn(u)).map((u) => u.id) : squadOf(o));
  if (mouse) return void (G.sel.clear(), squad(), deal());
  if (has) return command(x, y, dbl);
  under(x, y, 1) && say('Pick some units first', '', 2);
}
function boxPick(x0, y0, x1, y1, add) {
  let [a, b, c, d] = [min13(x0, x1), min13(y0, y1), max13(x0, x1), max13(y0, y1)];
  choose(G.s.units.filter((u) => { if (!u.alive || u.team) return !1; let [x, y] = view.screen(u.x, u.y, (u.K.air || 0) + 1); return x >= a && x <= c && y >= b && y <= d; }).map((u) => u.id), add);
}
var up = (e) => {
  let had = P.delete(e.pointerId);
  if (pinch) { P.size < 2 && (pinch = null); drag = null; return; }
  if (!drag || drag.id !== e.pointerId || !had) return;
  let d = drag;
  drag = null;
  if (e.type === 'pointercancel') return;
  if (d.mode === 'box') { G.mode === 'play' && boxPick(d.x0, d.y0, d.x, d.y, d.add); G.box && setBox(!1); return; }
  if (d.mode === 'pan') { (!fling || performance.now() - fling.t > 60) && (fling = null); return; }
  if (d.mode === 'ghost' && hypot10(d.x - d.x0, d.y - d.y0) > 6) return;
  fling = null;
  let t = performance.now(), dbl = t - lastTap.t < 330 && hypot10(lastTap.x - d.x0, lastTap.y - d.y0) < 26;
  lastTap = { t: dbl ? 0 : t, x: d.x0, y: d.y0 };
  if (!G.touch && G.mode === 'play' && d.b === 2) { let g = grab(d.x0, d.y0); return g && G.sel.size && command(g[0], g[1], d.add || dbl); }
  if (!G.touch && G.mode === 'yard' && G.plan) return d.b === 2 ? endPlan() : d.mode === 'ghost' ? void 0 : (tap(d.x0, d.y0), doPlan());
  tap(d.x0, d.y0, dbl, !G.touch);
};
ov.addEventListener('pointerup', up);
ov.addEventListener('pointercancel', up);
addEventListener('keydown', (e) => {
  if (e.metaKey || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || !$('#sheet').hidden) return;
  let k = e.key.toLowerCase();
  G.keys.add(e.key.length === 1 ? k : e.key);
  if (G.mode === 'yard') k === 'r' ? turn2() : k === 'enter' && G.plan ? doPlan() : k === 'escape' && G.plan ? endPlan() : (k === 'delete' || k === 'backspace') && act('gone');
  else if (G.mode === 'play') k === 'e' ? $('[data-n=all]').click() : k === 'h' ? act('halt') : k === 'b' ? act('back') : k === 'escape' ? (G.sel.size ? act('none') : menu()) : k === 'p' && menu();
});
addEventListener('keyup', (e) => { G.keys.delete(e.key); G.keys.delete(e.key.toLowerCase()); });
addEventListener('blur', () => { G.keys.clear(); P.clear(); drag = pinch = null; });

// ---------------------------------------------------------------- what just happened
function hear(list2) {
  let s = G.s, me = mySide(), live = G.mode === 'play' || G.mode === 'replay';
  for (let e of list2) {
    let k = e.x == null ? 1 : max13(0, 1.15 - hypot10(e.x - view.look.x, e.y - view.look.y) / (view.look.d * 0.75));
    if (G.mode !== 'title' && G.speed < 4)
      e.type === 'fire' && k > 0.1 ? sfx({ rifle: 'rifle', burst: 'rotary', twin: 'gun', rail: 'rail', rocket: 'rocket', heavy: 'cannon' }[e.tool], k, e.tool)
      : e.type === 'claw' && k > 0.1 ? sfx('claw', k, 'claw')
      : e.type === 'burst' && k > 0.1 ? sfx('shell', k * min13(1.2, e.r / 4), 'shell')
      : e.type === 'death' && k > 0.05 ? sfx('boom', k * min13(1.2, 0.4 + e.k * 0.6), 'boom')
      : e.type === 'fall' && sfx('boom', max13(0.35, k * 1.5), 'fall');
    if (!live) continue;
    if (e.type === 'alarm' && e.team === me) { let w = s.byId.get(e.id); say(`${w?.K.name || 'Something'} under fire`, 'bad', 3); G.alarms.push({ x: e.x, y: e.y, t: s.time }); }
    else if (e.type === 'fall') { let w = s.byId.get(e.id); w && w.kind !== 'keystone' && say(w.team === me ? `Your ${w.K.name.toLowerCase()} is down` : `Their ${w.K.name.toLowerCase()} is down`, w.team === me ? 'bad' : 'good', 4); }
    else if (e.type === 'made') say(`Fresh ${e.kind === 'marine' ? 'marines' : 'Rook'} for the base`, e.team === me ? 'good' : '', 3);
    else if (e.type === 'bark' && e.team === me) G.barks.length < 5 && (G.barks = G.barks.filter((b) => b.id !== e.id)).push({ id: e.id, text: e.text, t: s.time });
    else if (e.type === 'stormSoon') say('Dust storm coming. Solar will fail', '', 6);
    else if (e.type === 'storm') { snd.play('storm'); say('Storm. Solar power is down', '', 5); }
    else if (e.type === 'over') {
      G.was = G.mode;
      G.mode = 'end'; G.endT = 0; G.speed = 1; G.sel.clear();
      s.over.why !== 'wiped' && ((view.aimAt.x = e.x - 8), (view.aimAt.y = e.y), (view.aimAt.d = view.portrait ? 140 : 110));
      G.res = tell(s);
      squad();
      setTimeout(() => snd.play((e.win === me) ? 'win' : 'lose'), 1400);
    }
  }
}
// The end of a battle or a replay, once the dust has settled
function after() {
  if (G.was === 'replay' || G.mode === 'replay') {
    let d = G.d, whole = G.mode === 'end';
    G.mode = 'end'; G.was = null;
    if (whole && G.flip) { d.same = G.res.mark === d.res.mark; ev('replay_end', d.same ? 'same' : 'drift'); }
    return G.flip ? resultSheet(d, whole) : ownSheet();
  }
  G.was = null;
  let d = G.d, r = G.res;
  d.res = r; d.ops = G.ops; d.landed = G.s.landed; d.from = G.name;
  ev('battle_end', `${d.self ? 'self' : d.practice ? 'practice' : 'friend'}-${r.win ? 'held' : 'broke'}-${floor9(r.tick / 20)}`);
  if (!d.self && !d.practice) store.set('owed', { by: d.by, base: d.base, army: d.army, seed: d.seed, go: d.go, ops: d.ops, res: r, landed: d.landed, revenge: d.revenge });
  ownSheet();
}
var row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`,
  facts = (d) => { let r = d.res; return `<table>${row('Time', mmss(r.tick / 20))}${row('Base destroyed', r.broke + '%')}${row('Keystone left', r.key + '%')}${row('Attackers left', r.left)}${d.go > 1 ? row('Attempt', d.go) : ''}</table>`; },
  WHYS = { keystone: 'The Keystone is down.', time: 'Time ran out with the Keystone standing.', wiped: 'The whole army was lost.' };
function ownSheet() {
  let d = G.d, r = d.res, friend = !d.self && !d.practice, ready = store.get('ready', null);
  sheet(`<h2>${r.win ? (d.self ? 'Your base held' : 'Attack failed') : d.self ? 'You broke it' : 'Base broken'}</h2><p>${WHYS[r.why]}</p>${facts(d)}` +
    (friend ? btn('result', `Send ${esc(d.by)} the result`, 1) + (ready ? `<p class="small">Your base goes with it, so ${esc(d.by)} can hit back.</p>` : btn('answer', 'Build your base first, send both')) : '') +
    (d.self ? btn('yard', 'Back to building', 1) : '') + (d.practice ? btn('yard', 'Build your own base', 1) : '') +
    btn('again', 'Attack again') + btn('own', 'Watch it back') + (friend ? '' : btn('title', 'Leave')));
}
function resultSheet(d, seen) {
  let r = d.res;
  sheet(`<h2>${r.win ? 'Your base held' : `${esc(d.from)} broke your base`}</h2><p>${r.win ? `${esc(d.from)} attacked. ${WHYS[r.why]}` : WHYS[r.why]}</p>${facts(d)}` +
    (seen && d.same === !1 ? '<p class="small">The replay ended a little differently on this device. The result above is the real one.</p>' : '') +
    btn('replay', seen ? 'Watch it again' : 'Watch the attack', !seen) +
    (d.mine ? btn('revenge', `Attack ${esc(d.from)}&rsquo;s base`, seen) : '') +
    btn('rebuild', 'Change your base', seen && !d.mine) + btn('title', 'Leave'));
}

// ---------------------------------------------------------------- sending
function offer() {
  if (!G.base.length) return (snd.play('no'), say('Build something first', 'bad', 2));
  let L = left(), o = store.get('owed', null);
  sheet(`<h2>Send your base</h2>${L >= 100 ? `<p>You still have ${t0(L)} t to spend.</p>` : ''}<label for="who">Your name</label><input id="who" maxlength="14" autocomplete="given-name" enterkeyhint="done" value="${esc(G.name)}">` +
    (o ? btn('both', `Send ${esc(o.by)} your result and this base`, 1) + btn('base', 'Send only the base') : btn('base', 'Send it', 1)) + btn('shut', 'Keep building'));
}
function needName(then) {
  let i = $('#who'), n = tidy(i ? i.value : G.name);
  if (n) { G.name = n; store.set('name', n); return !0; }
  if (i) { i.focus(); i.placeholder = 'Type your name first'; return !1; }
  sheet(`<h2>Who are you?</h2><p>So they know who did it.</p><label for="who">Your name</label><input id="who" maxlength="14" autocomplete="given-name" enterkeyhint="done">${btn(then, 'Send it', 1)}`);
  return !1;
}
function sendBase() {
  if (!needName('base')) return;
  let b = G.base.map((q) => ({ ...q }));
  store.set('ready', b);
  ev('base_made', baseCost(b));
  share('Your base', `I've built a base on Mars. You have five minutes to break it.`, packBase({ by: G.name, base: b }), 'link_sent');
}
function sendResult(o, withBase) {
  if (!needName(withBase ? 'both' : 'result')) return;
  if (withBase) store.set('ready', G.base.map((q) => ({ ...q })));
  let r = o.res, mine2 = store.get('ready', null);
  if (mine2 && badBase(mine2)) mine2 = null;
  let text = r.win ? `Your base beat me. I destroyed ${r.broke}% of it.` : `I broke your base in ${mmss(r.tick / 20)}.`;
  share('Your result', text + (mine2 ? ' Watch it, then try mine.' : ' Watch how.'), packResult({ ...o, from: G.name, mine: mine2 }), 'result_sent');
}
function share(title, text, hash, name) {
  let url = HOME + '?src=' + (name === 'link_sent' ? 'base' : 'result') + '#' + hash;
  G.out = { text, url, name };
  sheet(`<h2>${title}</h2><p>${esc(text)}</p>${navigator.share ? btn('share', 'Send link', 1) : ''}${btn('copy', 'Copy link', !navigator.share)}<textarea readonly aria-label="Link">${esc(url)}</textarea><p class="small">The whole ${name === 'link_sent' ? 'base' : 'battle'} is inside the link, so send all of it.</p>${btn('sent', 'Done')}`);
}
function sentIt(how) {
  let o = G.out;
  if (!o.done) { o.done = 1; ev(o.name, how); o.name === 'result_sent' && store.set('owed', null); }
}
async function push2(how) {
  let o = G.out, all = o.text + '\n' + o.url;
  if (how === 'share') {
    try { await navigator.share({ text: o.text, url: o.url }); sentIt('share'); } catch (e) { if (e?.name !== 'AbortError') push2('copy'); }
    return;
  }
  let ok = !1, b = $('#sheet [data-s=copy]');
  try { await navigator.clipboard.writeText(all); ok = !0; } catch { let t = $('#sheet textarea'); if (t) { t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch {} } }
  if (b) b.textContent = ok ? 'Copied. Paste it in your chat' : 'Press and hold the link to copy it';
  ok && sentIt('copy');
}

// ---------------------------------------------------------------- sheets
var HOW = `<h2>How to play</h2><ul><li><b>Build.</b> Spend ${t0(BUDGET)} tonnes on buildings and units. Guns need power: too little and they fire slowly.</li><li><b>Send.</b> Your friend gets a link with your base in it. They spend the same on an army and get five minutes.</li><li><b>Nobody is home.</b> Your units defend by themselves. They help whatever is being hit, take cover and go for repairs. Set one to Stay put and it never leaves its post.</li><li><b>Attack.</b> Tap a card or All army, then tap the ground. They fight what they meet. Tap an enemy to go for it. Tap twice to march without stopping.</li><li><b>Match-ups.</b> Sentries break meks but cannot hit drones. Quills shred marines and drones. Harps outrange every gun. Mantises need to get close.</li><li><b>Win.</b> Bring down the Keystone.</li></ul>`;
function menu() {
  snd.play('ui');
  let m = G.mode;
  if (m === 'play') G.mode = 'pause';
  if (m === 'end') return;
  if (m === 'replay') G.halted = !0;
  G.from = m;
  sheet(`<h2>${m === 'play' || m === 'replay' ? 'Paused' : 'Menu'}</h2>${btn('resume', m === 'yard' ? 'Back to building' : 'Back to it', 1)}${m === 'yard' ? btn('fill', 'Fill for me: another ready-made base') + btn('wipe', 'Clear the ground') : ''}${m === 'play' ? btn('wits', `Units act for themselves: ${G.s.side[0].wits ? 'on' : 'off'}`) + btn('retreat', 'Give up this attack') : ''}${btn('how', 'How to play')}${btn('sound', `Sound: ${snd.muted ? 'off' : 'on'}`)}${btn('music', `Music: ${music.on ? 'on' : 'off'}`)}${m === 'play' ? '' : btn('title', 'Leave')}`);
}
$('#menu').addEventListener('click', menu);
function resume() {
  if (G.mode === 'pause') G.mode = 'play';
  if (G.mode === 'replay') { G.halted = !1; let b = $('[data-n=stop]'); b && (b.textContent = 'Pause'); }
  closeSheet();
}
function forget() { location.hash && history.replaceState(null, '', location.pathname); }
$('#sheet').addEventListener('click', (e) => {
  let a = e.target.dataset?.s, d = G.d;
  if (!a) return;
  snd.unlock();
  snd.play('ui');
  if (a === 'resume') resume();
  else if (a === 'shut' || a === 'sent') a === 'sent' ? (forget(), G.mode === 'yard' ? closeSheet() : demo()) : closeSheet();
  else if (a === 'how') sheet(HOW + btn(G.mode === 'title' || G.mode === 'pick' ? 'shut' : 'resume', 'Right', 1));
  else if (a === 'sound') (snd.toggle(), G.mode === 'pause' && (G.mode = 'play'), menu());
  else if (a === 'music') (music.toggle(), G.mode === 'pause' && (G.mode = 'play'), menu());
  else if (a === 'wits') (issue({ c: 'wits' }), (G.mode = 'play'), menu());
  else if (a === 'retreat') (ev('battle_quit'), brief(d));
  else if (a === 'fill') (closeSheet(), G.plan && endPlan(), fillYard());
  else if (a === 'wipe') (closeSheet(), G.plan && endPlan(), (G.base = []), (G.one = -1), keep(), redraw());
  else if (a === 'title') (forget(), demo());
  else if (a === 'yard' || a === 'answer') yard();
  else if (a === 'again') { let r = { by: d.by, base: d.base, self: d.self, practice: d.practice, note: d.note, revenge: d.revenge }; brief(r); }
  else if (a === 'own') watch(d, 0);
  else if (a === 'replay') watch(d, 1);
  else if (a === 'revenge') (ev('revenge_start', 'attack'), brief({ by: d.from, base: d.mine, revenge: 1 }));
  else if (a === 'rebuild') { ev('revenge_start', 'rebuild'); if (!G.base.length) ((G.base = d.base), keep()); forget(); yard(); }
  else if (a === 'base') sendBase();
  else if (a === 'both') sendResult(store.get('owed', null), !0);
  else if (a === 'result') sendResult(d.res ? d : store.get('owed', null), !1);
  else if (a === 'share' || a === 'copy') push2(a);
  else if (a[0] === 'p' && READY[a[1]]) { let R2 = READY[a[1]]; brief({ by: R2.name, note: R2.note, base: R2.base, practice: 1 }); }
});
$('#build').onclick = () => { snd.unlock(); snd.play('go'); yard(); };
$('#drill').onclick = () => { snd.unlock(); snd.play('ui'); sheet(`<h2>Practise</h2><p>Three ready-made bases. Each has a weakness.</p>${READY.map((r, i) => btn('p' + i, r.name)).join('')}${btn('shut', 'Back')}`); };
$('#how').onclick = () => { snd.unlock(); snd.play('ui'); sheet(HOW + btn('shut', 'Right', 1)); };

// A link decides where you start
function route() {
  let L = readLink(location.hash);
  if (!L) return demo();
  if (L.bad) {
    ev('link_bad', L.bad);
    demo();
    return sheet(L.bad === 'old' ? `<h2>Old link</h2><p>The game has changed since this link was made. Ask for a new one.</p>${btn('shut', 'Right', 1)}` : `<h2>Broken link</h2><p>Part of this link is missing. Ask your friend to send it again, and open it from the message itself.</p>${btn('shut', 'Right', 1)}`);
  }
  if (L.kind === 'b') { ev('link_opened'); return brief({ by: L.by, base: L.base }); }
  ev('result_opened', L.res.win ? 'held' : 'broken');
  G.d = L;
  G.flip = 1;
  enter('end', makeWar(L));
  view.jump(40, 0, view.portrait ? 200 : 140);
  resultSheet(L, !1);
}
addEventListener('hashchange', route);

// ---------------------------------------------------------------- small map, overlay, header
function drawMap() {
  let s = G.s, q = mw / (upr ? F.H : F.W), me = mySide();
  mg.globalAlpha = 1;
  mg.drawImage(base2, 0, 0, mw, mh);
  for (let w of s.works) if (w.alive) { let [a, b] = M2(w.x, w.y), z = max13(2.2, w.r * q * 0.62); mg.fillStyle = w.team !== me ? RED3 : '#35d0ba'; mg.fillRect(a - z, b - z, z * 2, z * 2); }
  for (let u of s.units) if (u.alive) { let [a, b] = M2(u.x, u.y), z = u.K.squad ? 1 : 1.7; mg.fillStyle = u.team !== me ? '#ff7a5c' : G.sel.has(u.id) ? '#fff' : '#8af5e4'; mg.fillRect(a - z, b - z, z * 2, z * 2); }
  let c = view.corners();
  if (c.every(Boolean)) { mg.strokeStyle = '#fff3dc'; mg.lineWidth = 1.5; mg.beginPath(); c.forEach((p, i) => mg[i ? 'lineTo' : 'moveTo'](...M2(...p))); mg.closePath(); mg.stroke(); }
}
var og = ov.getContext('2d'), dpr = 1;
function overlay() {
  let s = G.s, me = mySide();
  og.setTransform(dpr, 0, 0, dpr, 0, 0);
  og.clearRect(0, 0, view.w, view.h);
  if (G.mode === 'title' || !s) return;
  let z = 130 / view.look.d,
    bar = (x, y, w, k, c) => { og.fillStyle = INK2; og.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 6); og.fillStyle = c; og.fillRect(x - w / 2, y, w * max13(0, k), 3); },
    tone = (o) => (o.team !== me ? RED3 : o.hp < o.max * 0.35 ? AMBER2 : TEAL2),
    tag = (text, x, y, bg = INK2, fg = CREAM3) => { let w = og.measureText(text).width + 14; x = max13(w / 2 + 4, min13(view.w - w / 2 - 4, x)); og.fillStyle = bg; og.fillRect(x - w / 2, y - 11, w, 22); og.fillStyle = fg; og.fillText(text, x - w / 2 + 7, y + 1); return w; };
  og.font = `700 17px 'Sofia Sans Extra Condensed','Arial Narrow',sans-serif`;
  og.textBaseline = 'middle';
  if (G.mode === 'play' || G.mode === 'replay' || G.mode === 'end' || G.mode === 'pause') {
    for (let u of s.units) {
      if (!u.alive || !(G.sel.has(u.id) || (u.hp < u.max * 0.995 && u.flash < 4))) continue;
      let [x, y, ok] = view.screen(u.x, u.y, (u.K.air || 0) + u.K.h + 1.2);
      ok && x > -20 && x < view.w + 20 && y > 0 && y < view.h && bar(x, y, max13(14, u.K.r * 13 * z), u.hp / u.max, tone(u));
    }
    for (let w of s.works) {
      if (!w.alive) continue;
      let [x, y, ok] = view.screen(w.x, w.y, w.K.fleet != null ? 9 : 15), W = max13(30, w.r * 7 * z);
      if (!ok) continue;
      (w.flash < 5 || w.kind === 'keystone') && bar(x, y, W, w.hp / w.max, tone(w));
      w.K.drip && bar(x, y + 8, W, w.prog || 0, CREAM3);
    }
  } else {
    // your line, and how far the thing in hand can shoot
    let dash = (pts, c) => { for (let w of [[5, INK2], [2.5, c]]) { og.lineWidth = w[0]; og.strokeStyle = w[1]; og.setLineDash([11, 8]); og.beginPath(); pts.forEach((q, i) => { let [a, b] = view.screen(...q, 0.3); og[i ? 'lineTo' : 'moveTo'](a, b); }); og.stroke(); } og.setLineDash([]); },
      p = G.plan || G.base[G.one], e = G.mode === 'pick' ? s.byId.get([...G.sel][0]) : null,
      R = e ? [e.x, e.y, e.K.range || e.K.aura] : G.mode === 'yard' && p ? [p.x, p.y, thing(p.k).range || thing(p.k).aura] : null;
    G.mode === 'yard' && dash([[ZONE, -68], [ZONE, 0], [ZONE, 68]], AMBER2);
    R?.[2] && dash(Array.from({ length: 49 }, (_, i) => [R[0] + cos12((i * PI11) / 24) * R[2], R[1] + sin12((i * PI11) / 24) * R[2]]), G.plan?.bad ? '#ff7a5c' : CREAM3);
    let [x, y, ok] = view.screen(...s.P.hq[0], 0);
    ok && G.mode === 'yard' && y < view.h - 190 && tag('They land here', x, y, RED3, '#fff3e4');
    if (G.plan) { let [a, c, k] = view.portrait ? view.screen(ZONE, 30) : view.screen(ZONE, 24); k && c < view.h - 190 && tag('Build behind this line', a, c, CREAM3, INK2); }
    if (G.mode === 'yard') for (let b of G.base) if (b.hold) { let [a, c, k] = view.screen(b.x, b.y, UNITS[b.k].h + 3 + (UNITS[b.k].air || 0)); k && (og.fillStyle = AMBER2, og.beginPath(), og.arc(a, c, 5, 0, 7), og.fill()); }
  }
  G.barks = G.barks.filter((b) => s.time - b.t < 2.6 && s.byId.get(b.id)?.alive);
  let used = [];
  for (let b of G.barks) {
    let u = s.byId.get(b.id), [x, y, ok] = view.screen(u.x, u.y, (u.K.air || 0) + u.K.h + 2.4);
    if (!ok || x < 0 || y < 64 || x > view.w || y > view.h - 170) continue;
    let Y = y - 16, e = s.time - b.t;
    for (let q of used) abs10(q[0] - x) < 120 && abs10(q[1] - Y) < 25 && (Y = q[1] - 26);
    used.push([x, Y]);
    og.globalAlpha = max13(0, min13(1, e * 7, (2.6 - e) * 3));
    tag(b.text, x, Y);
    og.globalAlpha = 1;
  }
  if (G.box && !drag) ((og.strokeStyle = AMBER2), (og.lineWidth = 4), og.strokeRect(5, 54, view.w - 10, view.h - 60));
  if (drag?.mode === 'box') { og.fillStyle = 'rgba(243,223,196,.16)'; og.strokeStyle = CREAM3; og.lineWidth = 2; let r2 = [drag.x0, drag.y0, drag.x - drag.x0, drag.y - drag.y0]; og.fillRect(...r2); og.strokeRect(...r2); }
  G.alarms = G.alarms.filter((a) => s.time - a.t < 7);
}
var put = (el, t) => el.textContent !== t && (el.textContent = t);
function hud() {
  let s = G.s, m = G.mode, big = $('#tonnes b'), unit = $('#tonnes i'), bar = $('#power'), note = $('#sky'), k = 0, low = !1, label = '', n = '', warn = !1;
  if (m === 'yard' || m === 'pick') {
    let L = m === 'yard' ? left() : BUDGET - armyCost(G.army);
    put(big, t0(L));
    put(unit, 't left');
    if (m === 'yard') {
      let mk = WORKS.keystone.power, dr = 0;
      for (let b of G.base) { let p = WORKS[b.k]?.power || 0; p > 0 ? (mk += p) : (dr -= p); }
      k = dr / max13(1, mk); low = dr > mk; label = `${dr}/${mk} power`;
    }
    bar.style.visibility = m === 'yard' ? '' : 'hidden';
  } else {
    let left2 = max13(0, LIMIT - s.time), key = s.works.find((w) => w.kind === 'keystone' && w.alive);
    put(big, mmss(ceil3(left2)));
    put(unit, '');
    big.parentNode.classList.toggle('short', left2 < 60);
    k = key ? key.hp / key.max : 0; low = k < 0.35; label = `Keystone ${ceil3(k * 100)}%`;
    bar.style.visibility = '';
    let W = s.storm;
    W.on ? ((n = `Storm ${max13(0, ceil3(42 - W.t))}`), (warn = !0)) : W.next < 30 && ((n = `Storm in ${max13(0, ceil3(W.next))}`), (warn = W.next < 12));
  }
  m !== 'play' && m !== 'replay' && m !== 'end' && m !== 'pause' && big.parentNode.classList.remove('short');
  bar.classList.toggle('low', low);
  bar.classList.toggle('key', m !== 'yard');
  bar.querySelector('s').style.transform = `scaleX(${min13(1, k)})`;
  put(bar.querySelector('b'), label);
  put(note, n);
  note.classList.toggle('warn', warn);
  squad();
  G.plan && showPlan();
}

// ---------------------------------------------------------------- the clock
var prev = 0, slowN = 0, avg = 16, frameN = 0;
function tick(now) {
  requestAnimationFrame(tick);
  let raw = min13(250, now - prev);
  prev = now;
  loop(min13(0.1, raw / 1e3));
  if (document.visibilityState === 'visible' && frameN++ > 40 && raw < 200) {
    avg += (raw - avg) * 0.05;
    avg > 27 && ++slowN > 70 && view.quality > 0.34 ? ((view.quality = max13(0.34, view.quality * 0.78)), (slowN = 0), (avg = 20)) : avg <= 24 && (slowN = 0);
  }
}
function loop(dt) {
  let s = G.s, m = G.mode;
  if (!s) return;
  let run2 = m === 'play' || m === 'title' || (m === 'end' && !!G.was) || (m === 'replay' && !G.halted);
  if (run2) {
    G.acc += dt * (m === 'end' ? 0.45 : m === 'title' ? 0.8 : G.speed);
    let n = 0;
    while (G.acc >= DT && n++ < 14) {
      G.acc -= DT;
      if (G.mode === 'title') { let o = G.auto(); o && carry(s, o); }
      if (G.mode === 'replay') while (G.at < G.d.ops.length && G.d.ops[G.at].t <= s.tick) carry(s, G.d.ops[G.at++]);
      step(s);
      view.hear(s.events, s.time);
      hear(s.events);
      s.events.length = 0;
    }
    n > 14 && (G.acc = 0);
  } else if (m === 'yard' || m === 'pick') G.still = (G.still || 0) + dt;
  G.clock += dt;
  if (m === 'title' || (m === 'replay' && G.follow)) {
    let h = heart(s), k = 1 - Math.exp(-dt * 0.9);
    G.look = [G.look[0] + (h[0] - G.look[0]) * k, G.look[1] + (h[1] - G.look[1]) * k];
    if (m === 'title') { [view.aimAt.x, view.aimAt.y] = titleAim(); view.aimAt.d = view.portrait ? 120 : 100; view.look.yaw = sin12(G.clock * 0.035) * 0.14; view.look.pitch = -0.1; if (s.over && s.time > s.over.t + 5) return demo(); }
    else ((view.aimAt.x = G.look[0] - (view.portrait ? 4 : 0)), (view.aimAt.y = G.look[1]));
  }
  if (m !== 'title') ((view.look.yaw = view.look.pitch = 0), steer(dt));
  if (m === 'end' && G.was && (G.endT += dt) > 4.2 && $('#sheet').hidden) after();
  let time = s.time + (run2 ? G.acc - DT : 0), p = G.plan;
  if (m === 'yard' || m === 'pick') time = G.still; // nothing moves, but rings and flags still should
  view.frame(time, dt, run2 ? min13(1, G.acc / DT) : 1, G.sel, {
    pings: G.pings.map((q) => ({ ...q, t: q.t - G.clock + time })), bad: !!p?.bad,
    landing: m === 'yard' ? s.P.hq[0] : null,
  });
  G.pings = G.pings.filter((q) => G.clock - q.t < 0.7);
  overlay();
  if (m !== 'title') { hud(); G.n = (G.n || 0) + 1; G.n % 4 === 0 && drawMap(); G.n % 10 === 0 && deal(); }
  music.heat(m === 'title' ? 0.25 : run2 ? min13(1, s.shots.length / 14 + (s.storm.on ? 0.15 : 0)) : 0.1);
  music.tick();
}
function size() {
  view.resize(innerWidth, innerHeight);
  dpr = min13(2, devicePixelRatio || 1);
  ov.width = innerWidth * dpr;
  ov.height = innerHeight * dpr;
  G.s && G.mode !== 'title' && sizeMap();
}
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (G.mode === 'play') menu(); else if (G.mode === 'replay' && !G.halted) $('[data-n=stop]').click(); }
  prev = performance.now();
});
for (let e of ['gesturestart', 'dblclick']) document.addEventListener(e, (q) => q.preventDefault());
window.game = { G, view, loop, step, yard, brief, attack, issue, choose, route, demo, watch, after, packBase, packResult, readLink, READY, ARMIES, makeWar, startPlan, doPlan, foreman, mark16, tell, store };
requestAnimationFrame(() =>
  setTimeout(() => {
    size();
    G.art = view.portraits();
    route();
    size();
    window.CAPTURE ? loop(0.016) : requestAnimationFrame((t) => { prev = t; tick(t); });
    $('#load').classList.add('off');
    window.ready = 1;
  }, 30),
);
