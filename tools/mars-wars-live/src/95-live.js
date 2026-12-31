// THE LINE BETWEEN TWO DEVICES, the invite, and the sheets.
// Uses Heavy Carat's relay (belt-relay): it passes small messages between everyone in a room and keeps nothing.
// The maker of the match is side 0 and picks the field; the friend is side 1.
var Q9 = new URLSearchParams(location.search),
  LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname),
  RELAY = (LOCAL && Q9.get('relay')) || 'wss://belt-relay.calhalla.workers.dev/room/',
  HERE = location.origin + location.pathname,
  rid = (n) => { let c = ''; while (n--) c += 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]; return c; },
  tidy = (v) => [...String(v ?? '').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 14).join('').trim(),
  // code: the room. id: the match, new for every rematch. L: the lockstep, once a match is on
  NET = { host: !0, code: '', tag: '', ws: null, up: !1, tries: 0, to: 0, name: '', pal: '', palTag: '', palAt: 0, id: '', map: 0, seed: 0, L: null, going: !1, mine: !1, his: !1, back: null, gone: !1, full: '' },
  heldEv = [],
  ev = (n, d) => { heldEv.push([n, d]); flushEv(); },
  flushEv = () => { if (window.kgEvent) for (let [n, d] of heldEv.splice(0)) try { window.kgEvent(n, d); } catch {} },
  T0 = () => performance.now(),
  pal = () => NET.pal || 'Your friend';
NET.name = store.get('name', '');

function nsend(o) {
  let w = NET.ws;
  if (!w || w.readyState !== 1) return;
  let t = JSON.stringify(o);
  if (t.length > 600) return console.error('message too long', o.k, t.length);
  try { w.send(t); } catch {}
}
function connect() {
  clearTimeout(NET.to);
  let old = NET.ws, ws;
  NET.ws = null;
  if (old) { old.onclose = old.onmessage = null; try { old.close(); } catch {} }
  if (!NET.code) return;
  try { ws = new WebSocket(RELAY + NET.code); } catch { return retry(); }
  NET.ws = ws;
  // a line that neither opens nor fails is a dead one
  let slow = setTimeout(() => ws.readyState === 0 && NET.ws === ws && connect(), 8000);
  ws.onopen = () => { clearTimeout(slow); NET.tries = 0; NET.up = !0; beat(!0); lobby(); };
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.d && typeof m.d === 'object') try { heard(m.d); } catch (x) { console.error(x); } };
  ws.onclose = () => { clearTimeout(slow); if (NET.ws === ws) { NET.ws = null; NET.up = !1; lobby(); retry(); } };
}
function retry() { NET.tries++; NET.to = setTimeout(connect, min13(4000, 400 * NET.tries)); }
// Said again and again until answered, so nothing here depends on one message arriving
var beatAt = 0;
function beat(now) {
  if (NET.L && NET.id) NET.L.flush(now);
  if (NET.back) askBack();
  if (!now && T0() - beatAt < 900) return;
  beatAt = T0();
  let me = { v: VERSION, g: NET.tag, nm: NET.name };
  if (NET.host) nsend({ k: 'host', ...me, map: NET.map, to: NET.palTag, id: NET.id, seed: NET.seed, on: NET.going ? 1 : 0, e: NET.L ? NET.L.k : 0, r: NET.mine ? 1 : 0, wt: G.mode === 'title' ? 1 : 0 });
  else if (NET.joined) nsend({ k: 'pal', ...me, id: NET.id, r: NET.mine ? 1 : 0 });
  if (NET.palAt && T0() - NET.palAt > 6000 && !NET.gone) { NET.gone = !0; lobby(); }
}
setInterval(() => { flushEv(); NET.code && beat(); }, 50);

function heard(d) {
  if (d.k === 't') { if (NET.L && d.id === NET.id) { alive(); NET.L.hear(d); NET.L.drift && drifted(); } return; }
  if (d.k === 'need') { if (NET.L && d.id === NET.id && !NET.back) giveBack(d); return; }
  if (d.k === 'old') { if (NET.back && d.id === NET.id) takeBack(d); return; }
  if (d.k === 'bye') { if (d.g === NET.palTag || (!NET.host && d.h)) left(); return; }
  if (d.k === 'host' && !NET.host) {
    if (d.v !== VERSION) return stale();
    NET.pal = tidy(d.nm); NET.map = MAPS[d.map] ? d.map : 0; NET.hostSeen = !0;
    if (d.to && d.to !== NET.tag) { if (NET.full !== 'full') { NET.full = 'full'; lobby(); } return; }
    NET.full = '';
    alive();
    NET.palTag = d.g; NET.his = !!d.r; NET.seated = d.to === NET.tag;
    if (NET.seated && d.on && d.id && d.id !== NET.id && NET.joined) begin(d.id, NET.map, d.seed >>> 0, d.e > 30);
    return lobby();
  }
  if (d.k === 'pal' && NET.host) {
    if (d.v !== VERSION) return stale();
    if (NET.palTag && NET.palTag !== d.g) { if (NET.going || !NET.gone) return; }
    let fresh = NET.palTag !== d.g;
    NET.palTag = String(d.g).slice(0, 12); NET.pal = tidy(d.nm); NET.his = !!d.r && d.id === NET.id;
    alive();
    if (fresh) { snd.play('done'); ev('live_joined'); beat(!0); }
    if (NET.over && NET.mine && NET.his) launch();
    lobby();
  }
}
function alive() { let was = NET.gone; NET.palAt = T0(); NET.gone = !1; was && lobby(); }
function stale() { NET.code = ''; NET.ws?.close(); sheet(`<h2>Refresh needed</h2><p>One of you has an older copy of the game. Refresh the page on both phones, then make a new invite.</p>${btn('fresh', 'Refresh', 1)}`); }

// --- orders
function cmd(...c) { NET.L && G.mode === 'play' && !NET.back && (NET.L.say(c), (NET.hurry = !0)); }
function newStep(id) {
  return Lockstep({ me: ME, now: T0, send: (o) => { o.id = id; nsend(o); }, maxLen: 540 });
}
function launch() { NET.id = rid(6); NET.seed = 1 + floor9(Math.random() * 4e9); NET.going = !0; begin(NET.id, NET.map, NET.seed); beat(!0); }
function begin(id, map, seed, back) {
  NET.id = id; NET.map = map; NET.seed = seed; NET.going = !0; NET.over = !1; NET.mine = NET.his = !1; NET.shownLobby = !1;
  ME = NET.host ? 0 : 1;
  NET.L = newStep(id);
  NET.back = back ? { a: [], b: [], at: 0 } : null;
  store.set('match', { code: NET.code, host: NET.host, tag: NET.tag, palTag: NET.palTag, pal: NET.pal, id, map, seed, t: Date.now() });
  let s = makeLive({ map, seed });
  G.s = s; G.map = map; G.ai = []; G.sel.clear(); G.groups = {}; G.plan = null; view.setGhost(null); G.box = !1; G.aiming = !1; G.alarms = []; G.barks = []; G.pings = []; G.saw = {}; G.mode = 'play'; G.endT = 0; G.acc = 0; G.said = ''; G.stuck = 0;
  $('#place').hidden = !0; $('#box').classList.remove('live');
  view.setMatch(s);
  view.lens = !1;
  let [x, y] = s.P.hq[ME];
  view.jump(x + DD() * (view.portrait ? 22 : 12), y, view.portrait ? 165 : 120);
  $('#title').hidden = !0; $('#hud').hidden = !1; $('#say').textContent = '';
  closeSheet();
  tab('works');
  sizeMap();
  back || (say(`${s.P.name}. Bring down ${pal()}'s Keystone`, '', 6), snd.play('go'), ev('live_start', NET.host ? 'host' : 'friend'));
  awake();
}
async function awake() { try { NET.lock = await navigator.wakeLock?.request('screen'); } catch {} }

// --- coming back after a reload: the other device still has every order, so ask for them and run the battle again, fast
function askBack() {
  let B = NET.back;
  if (B.done || T0() - B.at < 700) return;
  B.at = T0();
  nsend({ k: 'need', id: NET.id, a: B.a.length, b: B.b.length });
}
// quiet turns are written as one number
function crush(list, from, room) {
  let out = [], size = 0, i = from;
  while (i < list.length) {
    let q = 0;
    while (i + q < list.length && !list[i + q].length) q++;
    let e = q || list[i], n = JSON.stringify(e).length + 1;
    if (size + n > room) break;
    out.push(e); size += n; i += q || 1;
  }
  return out;
}
function giveBack(d) {
  let L = NET.L, [A, B] = ME ? [L.his, L.my] : [L.my, L.his], a = crush(A, d.a | 0, 235), b = crush(B, d.b | 0, 235);
  alive();
  nsend({ k: 'old', id: NET.id, a, b, i: d.a | 0, j: d.b | 0, A: A.length, B: B.length });
}
function takeBack(d) {
  if (NET.back.done) return;
  let B = NET.back, add = (to, from, list) => { if (to.length === from && Array.isArray(list)) for (let e of list) if (Array.isArray(e)) to.push(e); else for (let i = 0; i < e; i++) to.push([]); };
  add(B.a, d.i, d.a); add(B.b, d.j, d.b);
  alive();
  B.of = d.A + d.B;
  if (B.a.length >= d.A && B.b.length >= d.B) {
    let L = NET.L;
    B.done = !0;
    L.my.push(...(ME ? B.b : B.a)); L.his.push(...(ME ? B.a : B.b));
    L.ack = L.my.length;
    B.k = L.his.length;
  } else B.at = 0;
}
function catchUp() {
  let L = NET.L, s = G.s, B = NET.back, t = T0();
  if (!B.done) return;
  while (T0() - t < 28 && L.ready() && L.k < L.my.length && !s.over) { runTurn(L, s); for (let i = 0; i < TURN; i++) { step(s); late(s); } s.events.length = 0; }
  if (!L.ready() || L.k >= L.my.length || s.over) {
    NET.back = null;
    G.saw.meksTab = G.saw.go = 1;
    ev('live_back');
    say('Back in the fight', 'good', 3);
    if (s.over) { s.events.push({ type: 'over', win: s.over.win, x: 0, y: 0 }); hear(s.events); s.events.length = 0; }
  }
}
function runTurn(L, s) { let [a, b] = L.take(); for (let c of a) carry(s, 0, c); for (let c of b) carry(s, 1, c); }

// ---------------------------------------------------------------- sheets
function sheet(html) { $('#sheet>div').innerHTML = html; $('#sheet>div').scrollTop = 0; $('#sheet').hidden = !1; NET.shownLobby = !1; }
function closeSheet() { document.activeElement?.blur?.(); $('#sheet').hidden = !0; NET.shownLobby = !1; }
var btn = (a, t, go) => `<button data-s="${a}"${go ? ' class="go"' : ''}>${t}</button>`,
  nameBox = () => `<label for="who">Your name</label><input id="who" maxlength="14" autocomplete="given-name" enterkeyhint="done" value="${esc(NET.name)}">`,
  inviteUrl = () => `${HERE}?join=${NET.code}`,
  HOW = '<h2>How to play</h2><ul><li><b>Live.</b> You both build and fight at the same time. Nothing pauses.</li><li><b>Dig.</b> Print a smelter near the slate-blue ore. Its Badger hauls by itself, and strips wrecks too.</li><li><b>Power.</b> Solar is cheap and fails in dust storms. A reactor does not.</li><li><b>Fight.</b> Tap a mek, or All army, then tap the ground. They fight anything they meet. Tap twice to march without stopping.</li><li><b>They think.</b> Leave them alone and they scout, guard, help each other and go for repairs. Your orders always come first. Hold pins them to the spot.</li><li><b>Match-ups.</b> Jackals and marines beat drones. Rooks hold the line. Mantises rush guns. Kestrels crack heavy plate. Harps outrange turrets.</li><li><b>Win.</b> Bring down their Keystone. After nine minutes both Keystones start to fail, and the stronger one wins.</li></ul><p>To learn it alone first, play <a href="/red-tonnage/">Red Tonnage</a> against the computer. It has the same units and buildings.</p>';
function takeName() { let i = $('#who'); if (i) { let n = tidy(i.value); if (n) { NET.name = n; store.set('name', n); } } }

function makeRoom() {
  NET.host = !0; NET.code = 'MW' + rid(5); NET.tag = rid(10); NET.palTag = ''; NET.pal = ''; NET.id = ''; NET.going = !1; NET.L = null; NET.over = !1; NET.gone = !1; NET.palAt = 0; NET.map = G.map; NET.mine = NET.his = !1; NET.back = null; NET.sent = !1;
  history.replaceState(null, '', location.pathname + '?room=' + NET.code + (LOCAL && Q9.get('relay') ? '&relay=' + Q9.get('relay') : ''));
  store.set('room', { code: NET.code, tag: NET.tag, map: NET.map, t: Date.now() });
  ev('live_host');
  connect();
  invite();
}
function invite() {
  sheet(`<h2>Invite a friend</h2>${nameBox()}${navigator.share ? btn('share', 'Send the invite', 1) : ''}${btn('copy', 'Copy the link', !navigator.share)}<p class="small">${esc(inviteUrl())}</p><p class="state" id="state"></p>${btn('go', 'Start the match', 1)}${btn('leave', 'Cancel')}`);
  NET.shownLobby = 'invite';
  lobby();
}
function joinRoom(code) {
  let old = store.get('seat', null);
  NET.host = !1; NET.code = code; NET.tag = old?.code === code ? old.tag : rid(10); NET.joined = !1;
  store.set('seat', { code, tag: NET.tag, t: Date.now() });
  demo();
  sheet(`<h2 id="from">You are invited</h2><p>One field, two bases, both of you live. About ten minutes.</p>${nameBox()}${btn('join', 'Join', 1)}${btn('how', 'How to play')}<p class="state" id="state"></p>`);
  NET.shownLobby = 'join';
  ev('live_opened');
  connect();
  lobby();
}
// Bring whichever sheet is up into line with what is known
function lobby() {
  let L = NET.shownLobby, st = $('#state'), t = '';
  if (!L || !st) return;
  let here = NET.palAt && !NET.gone;
  if (L === 'invite') {
    t = !NET.up ? 'Connecting' : here ? `<b>${esc(pal())} is here.</b>` : NET.palAt ? `${esc(pal())} stepped away. Waiting for them` : 'Waiting for them to open it. Come back to this page after you send it.';
    let g = $('#sheet [data-s=go]');
    g.hidden = !here;
    for (let q of ['share', 'copy']) { let b = $(`#sheet [data-s=${q}]`); b && b.classList.toggle('go', !here && (q === 'share' || !navigator.share)); }
  } else if (L === 'join') {
    $('#from').textContent = NET.pal ? `${NET.pal} wants a fight` : 'You are invited';
    t = NET.full ? 'This match already has two players. Ask for a new invite.' : !NET.up ? 'Connecting' : !NET.hostSeen ? 'Waiting for your friend to have the game open' : NET.gone ? `${esc(pal())} stepped away. Waiting for them` : NET.joined ? `<b>You are in.</b> Waiting for ${esc(pal())} to start` : `${esc(pal())} is ready. Field: ${MAPS[NET.map].name}`;
    let b = $('#sheet [data-s=join]');
    b.hidden = NET.joined || !!NET.full;
  } else if (L === 'end') {
    t = NET.gone ? `${esc(pal())} has gone` : NET.mine && !NET.his ? `Waiting for ${esc(pal())} to say yes` : NET.his && !NET.mine ? `<b>${esc(pal())} wants a rematch</b>` : '';
    let b = $('#sheet [data-s=again]');
    b && ((b.disabled = NET.mine), (b.textContent = NET.mine ? 'Rematch asked for' : 'Rematch'));
  }
  st.innerHTML !== t && (st.innerHTML = t);
}
function menu() {
  if (G.mode !== 'play') return;
  snd.play('ui');
  let S = G.s.side[ME];
  sheet(`<h2>Menu</h2><p>The battle carries on while this is open.</p>${btn('shut', 'Back to it', 1)}${btn('how', 'How to play')}${btn('wits', `Units act for themselves: ${S.wits ? 'on' : 'off'}`)}${btn('sound', `Sound: ${snd.muted ? 'off' : 'on'}`)}${btn('music', `Music: ${music.on ? 'on' : 'off'}`)}${btn('quit', G.quitSure ? 'Sure? This loses the match' : 'Give up')}<p class="small">Your orders take ${((NET.L.ahead * TURN) / 20).toFixed(1)} s to arrive on this line.</p>`);
}
function finish() {
  let s = G.s, won = s.over.win === ME, A = s.side[ME], B = s.side[1 - ME], m = s.over.t,
    row = (n, a, b) => `<tr><td>${n}</td><td>${a}</td><td>${b}</td></tr>`, t = (v) => round5(max13(0, v)).toLocaleString('en-GB');
  NET.over = !0; NET.going = !1;
  store.set('match', null);
  won && store.set('wins', store.get('wins', 0) + 1);
  let why = s.quit != null ? (won ? `${esc(pal())} gave up.` : 'You gave up.') : won ? `${esc(pal())}'s Keystone fell.` : 'Your Keystone fell.';
  ev('live_end', `${s.quit != null ? 'quit' : 'keystone'}-${floor9(m / 60)}m`);
  sheet(`<h2>${won ? 'You won' : `${esc(pal())} won`}</h2><p>${why}</p><table><tr><th></th><th>You</th><th>${esc(pal())}</th></tr>${row('Time', `${floor9(m / 60)}:${String(floor9(m % 60)).padStart(2, '0')}`, '')}${row('Ore dug, t', t(A.mined - A.salvaged), t(B.mined - B.salvaged))}${row('Salvage, t', t(A.salvaged), t(B.salvaged))}${row('Sent out', A.made, B.made)}${row('Lost', A.lost, B.lost)}</table><p class="state" id="state"></p>${btn('again', 'Rematch', 1)}${NET.host ? btn('field', `Field: ${MAPS[NET.map].name}`) : ''}${btn('leave', 'Leave')}`);
  NET.shownLobby = 'end';
  lobby();
}
function left() {
  if (NET.over || G.mode !== 'play') { NET.gone = !0; NET.palAt = NET.palAt || 1; if (NET.host && !NET.going) NET.palTag = ''; return lobby(); }
  sheet(`<h2>${esc(pal())} has left</h2><p>The match is yours.</p>${btn('leave', 'Right', 1)}`);
}
function drifted() {
  if (NET.toldDrift === NET.id) return;
  NET.toldDrift = NET.id;
  ev('live_drift', String(NET.L.drift));
  G.mode = 'end'; G.endT = -1e9; NET.over = !0; NET.going = !1; store.set('match', null);
  sheet(`<h2>The phones disagree</h2><p>Your two screens stopped showing the same battle, so this match can't finish fairly. It happened at ${floor9(NET.L.drift / 1200)}:${String(floor9(NET.L.drift / 20) % 60).padStart(2, '0')}.</p><p class="state" id="state"></p>${btn('again', 'Rematch', 1)}${btn('leave', 'Leave')}`);
  NET.shownLobby = 'end';
  lobby();
}
function leave() {
  nsend({ k: 'bye', g: NET.tag, h: NET.host ? 1 : 0 });
  let w = NET.ws;
  NET.code = ''; NET.L = null; NET.id = ''; NET.going = !1; NET.ws = null; NET.up = !1; NET.back = null; NET.joined = !1; NET.palAt = 0; NET.hostSeen = !1;
  clearTimeout(NET.to);
  if (w) { w.onclose = null; setTimeout(() => w.close(), 200); }
  store.set('match', null); store.set('room', null); store.set('seat', null);
  history.replaceState(null, '', location.pathname);
  NET.lock?.release?.().catch(() => {});
  closeSheet();
  demo();
}
async function sendInvite(how) {
  takeName();
  let text = 'Fight me live on Mars. Tap to join:', url = inviteUrl(), ok = !1;
  if (how === 'share') { try { await navigator.share({ text, url }); ev('live_sent', 'share'); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + ' ' + url); ok = !0; } catch {}
  let b = $('#sheet [data-s=copy]');
  b && (b.textContent = ok ? 'Copied. Paste it in your chat' : 'Copy the address below');
  ok && ev('live_sent', 'copy');
}
$('#sheet').addEventListener('click', (e) => {
  let a = e.target.dataset?.s;
  if (!a || e.target.disabled) return;
  snd.unlock();
  snd.play('ui');
  if (a !== 'quit') G.quitSure = 0;
  if (a === 'shut') closeSheet();
  else if (a === 'fresh') location.replace(location.pathname);
  else if (a === 'how') { let was = NET.shownLobby; takeName(); sheet(HOW + btn(was === 'join' ? 'rejoin' : G.mode === 'play' ? 'menu' : 'shut', 'Right', 1)); }
  else if (a === 'rejoin') { let s = NET.pal; sheet(`<h2 id="from"></h2><p>One field, two bases, both of you live. About ten minutes.</p>${nameBox()}${btn('join', 'Join', 1)}${btn('how', 'How to play')}<p class="state" id="state"></p>`); NET.shownLobby = 'join'; lobby(); }
  else if (a === 'menu') menu();
  else if (a === 'sound') (snd.toggle(), menu());
  else if (a === 'music') (music.toggle(), menu());
  else if (a === 'wits') (cmd('w'), closeSheet(), say(`Units ${G.s.side[ME].wits ? 'wait for your orders' : 'act for themselves'}`, '', 3));
  else if (a === 'quit') { if (G.quitSure) { G.quitSure = 0; cmd('q'); closeSheet(); } else { G.quitSure = 1; menu(); } }
  else if (a === 'share' || a === 'copy') sendInvite(a);
  else if (a === 'go') { takeName(); NET.palAt && !NET.gone && launch(); }
  else if (a === 'join') { takeName(); if (!NET.name) return ($('#who').focus(), ($('#who').placeholder = 'Type your name first')); NET.joined = !0; ev('live_join'); beat(!0); lobby(); }
  else if (a === 'again') { NET.mine = !0; ev('live_again'); if (NET.host && NET.his) launch(); else { beat(!0); lobby(); } }
  else if (a === 'field') { NET.map = (NET.map + 1) % MAPS.length; G.map = NET.map; store.set('map', NET.map); e.target.textContent = `Field: ${MAPS[NET.map].name}`; beat(!0); }
  else if (a === 'leave') leave();
});
$('#sheet').addEventListener('input', () => { takeName(); });
$('#start').onclick = () => { snd.unlock(); snd.play('go'); makeRoom(); };
$('#how').onclick = () => { snd.unlock(); snd.play('ui'); sheet(HOW + btn('shut', 'Right', 1)); };

// ---------------------------------------------------------------- the clock
var prev = 0, slowN = 0, avg = 16, frameN = 0;
function tick(now) {
  requestAnimationFrame(tick);
  let raw = min13(250, now - prev);
  prev = now;
  loop(min13(0.25, raw / 1e3));
  if (document.visibilityState === 'visible' && frameN++ > 40 && raw < 200) {
    avg += (raw - avg) * 0.05;
    avg > 27 && ++slowN > 70 && view.quality > 0.34 ? ((view.quality = max13(0.34, view.quality * 0.78)), (slowN = 0), (avg = 20)) : avg <= 24 && (slowN = 0);
  }
}
function play(dt) {
  let L = NET.L, s = G.s, n = 0;
  if (NET.back) return catchUp();
  // the device that runs ahead eases off; one that has fallen behind hurries
  let behind = L.his.length - L.k - L.ahead;
  G.acc += dt * (1 - max13(-0.1, min13(0.2, L.lead() * 0.06))) * (behind > 3 ? 1.35 : 1);
  while (G.acc >= DT && n++ < 8) {
    if (s.tick % TURN === 0) {
      let had = L.my.length;
      L.book();
      if (L.my.length > had && NET.hurry) { NET.hurry = !1; L.flush(!0); }
      if (!L.ready()) {
        if (L.k > 5 && G.stuck < 0.4) L.waited += dt * 1e3;
        G.stuck += dt;
        G.acc = DT;
        break;
      }
      G.stuck = 0;
      runTurn(L, s);
    }
    G.acc -= DT;
    step(s);
    late(s);
    if (s.tick % 200 === 0) { L.marks[s.tick] = mark32(s); for (let q in L.marks) if (q < s.tick - 1200) delete L.marks[q]; }
    view.hear(s.events, s.time);
    hear(s.events);
    s.events.length = 0;
    if (G.mode !== 'play') { store.set('match', null); break; }
  }
  if (n > 8) G.acc = min13(G.acc, 0.5);
}
function free1(dt) {
  let s = G.s, n = 0;
  G.acc += dt * (G.mode === 'end' ? 0.45 : 0.8);
  while (G.acc >= DT && n++ < 6) {
    G.acc -= DT;
    step(s);
    if (G.mode === 'title') for (let a of G.ai) a.think(s, DT);
    view.hear(s.events, s.time);
    hear(s.events);
    s.events.length = 0;
  }
  n > 6 && (G.acc = 0);
}
function loop(dt) {
  let s = G.s, m = G.mode;
  if (!s) return;
  m === 'play' ? play(dt) : free1(min13(0.1, dt));
  s = G.s;
  G.clock += dt;
  if (G.mode === 'title') {
    let t = G.clock * 0.05, f2 = titleAim();
    view.aimAt.x = f2[0]; view.aimAt.y = f2[1]; view.look.yaw = sin12(t * 0.7) * 0.14; view.look.pitch = -0.1; view.aimAt.d = view.portrait ? 132 : 100;
  } else { view.look.yaw = view.look.pitch = 0; steer(min13(0.1, dt)); }
  if (G.mode === 'end' && (G.endT += dt) > 4.6 && !NET.over) finish();
  let a = min13(1, G.acc / DT), time = s.time + G.acc - DT;
  view.frame(time, min13(0.1, dt), a, G.sel, { pings: G.pings.map((p) => ({ ...p, t: p.t - G.clock + time })) });
  G.pings = G.pings.filter((p) => G.clock - p.t < 0.7);
  overlay();
  if (G.mode !== 'title') { hud(); G.n = (G.n || 0) + 1; G.n % 4 === 0 && drawMap(); G.n % 10 === 0 && deal(); }
  // say so when the battle is standing still, and why
  let w = $('#wait'), txt = G.mode !== 'play' ? '' : NET.back ? (NET.back.done ? `Catching up ${floor9((100 * NET.L.k) / max13(1, NET.L.his.length))}%` : 'Rejoining the battle') : G.stuck > 0.8 ? (!NET.up ? 'You are offline. Reconnecting' : s.tick < 4 ? `Waiting for ${pal()} to load` : `Waiting for ${pal()}`) : '';
  w.hidden = !txt;
  w.firstChild.textContent !== txt && (w.firstChild.textContent = txt);
  w.lastChild.hidden = !(G.stuck > 20);
  music.heat(G.mode === 'title' ? 0.25 : min13(1, s.shots.length / 14 + (s.storm.on ? 0.15 : 0) + (G.alarms.some((q) => s.time - q.t < 8) ? 0.3 : 0)));
  music.tick();
}
$('#wait button').onclick = () => leave();
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => {
  prev = performance.now();
  // phones cut the line when the page is hidden: pick it up again at once
  if (!document.hidden) { if (NET.code && (!NET.ws || NET.ws.readyState > 1)) connect(); else NET.code && beat(!0); G.mode === 'play' && awake(); }
});
addEventListener('online', () => NET.code && connect());
addEventListener('pageshow', (e) => e.persisted && NET.code && connect());
for (let e of ['gesturestart', 'dblclick']) document.addEventListener(e, (q) => q.preventDefault());

// Where to start: an invite, a match that was cut off, a room left open, or the title
function route() {
  let join = (Q9.get('join') || '').toUpperCase(), room = (Q9.get('room') || '').toUpperCase(), code = /^MW[A-Z0-9]{5}$/.test(join) ? join : /^MW[A-Z0-9]{5}$/.test(room) ? room : '', m = store.get('match', null), r2 = store.get('room', null);
  if (code && m && m.code === code && m.host === !join && Date.now() - m.t < 45 * 6e4) {
    Object.assign(NET, { host: m.host, code, tag: m.tag, palTag: m.palTag, pal: m.pal, joined: !0, hostSeen: !0 });
    begin(m.id, m.map, m.seed, !0);
    return connect();
  }
  if (join && code) return joinRoom(code);
  demo();
  if (room && code && r2?.code === code && Date.now() - r2.t < 45 * 6e4) {
    Object.assign(NET, { host: !0, code, tag: r2.tag, map: r2.map });
    G.map = r2.map;
    connect();
    return invite();
  }
  (join || room) && history.replaceState(null, '', location.pathname);
}
window.game = { G, NET, view, loop, step, cmd, tap, press, startPlan, doPlan, choose, command, menu, mark32, carry, get ME() { return ME; }, store, leave };
requestAnimationFrame(() =>
  setTimeout(() => {
    size();
    art = view.portraits();
    fields();
    route();
    size();
    requestAnimationFrame((t) => { prev = t; tick(t); });
    $('#load').classList.add('off');
    window.ready = 1;
  }, 30),
);
