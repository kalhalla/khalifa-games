
// ============================================================ FLOW
const note = (k, v) => { try { window.kgEvent && window.kgEvent(k, v); } catch (e) {} }, COARSE = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
// ---- CrazyGames: everything here does nothing anywhere else
const cg = f => { if (!PORTAL || !window.CGSDK) return; try { const r = f(window.CGSDK); if (r && r.catch) r.catch(() => {}); return r; } catch (e) {} }; let cgOn = false, cgKey = '', cgLink = '', hold = false, paused = false;
const playing = v => { if (v !== cgOn) { cgOn = v; cg(s => v ? s.game.gameplayStart() : s.game.gameplayStop()); } };
function cgRoom() { if (!PORTAL || !NET.on || !NET.joined) return; const free = NET.seats.filter(Boolean).length < 4, k = NET.code + free; if (k === cgKey) return; const fresh = !cgKey.startsWith(NET.code); cgKey = k; cg(s => s.game.updateRoom({ roomId: NET.code, isJoinable: free, inviteParams: { room: NET.code } })); if (fresh) { cgLink = ''; Promise.resolve(cg(s => s.game.inviteLink({ room: NET.code }))).then(l => { cgLink = l || ''; lobby(); }, () => {}); } }
function cgLeft() { if (cgKey) cg(s => s.game.leftRoom()); cgKey = cgLink = ''; }
function sound() { const m = !!store.mute || !!cg(s => s.game.settings && s.game.settings.muteAudio); SND.mute(m); document.querySelectorAll('.snd').forEach(e => e.textContent = store.mute ? 'SOUND OFF' : 'SOUND ON'); }
const INVITED = (QS.get('join') || cg(s => s.game.getInviteParam('room')) || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), okCode = /^DD[A-Z0-9]{6}$/.test(INVITED);
const linkTo = () => PORTAL && !LOCAL ? cgLink : location.origin + location.pathname + '?join=' + NET.code + (LOCAL && QS.get('relay') ? '&relay=' + encodeURIComponent(QS.get('relay')) : '');
function screen(n) { pause(false); playing(n === 'race' && !hold); for (const e of ['menu', 'lobby', 'card']) $(e).classList.toggle('show', e === n); const r = n === 'race'; $('hud').classList.toggle('show', r || n === 'card'); $('ped').classList.toggle('show', r && COARSE); $('burn').classList.toggle('show', r && COARSE && me && me.f.k === 'rocket'); $('quit').classList.toggle('show', r); $('tuneB').style.display = n === 'menu' && !PORTAL ? '' : 'none'; if (n !== 'menu') $('tune').classList.remove('show'); if (!r) { $('hint').classList.remove('show'); $('call').classList.remove('show'); $('wl').style.opacity = $('wr').style.opacity = 0; inp.on = false; inp.steer = inp.pedal = 0; knob.style.display = 'none'; pid = ped = null; } }
function idle() { phase = 'menu'; me = null; start(null); SND.engine('car', 0, false); SND.rocket(false); }
function menu() { leaveRoom(); idle(); screen('menu'); rides(); if (okCode && !menu.seen) { $('friends').hidden = $('go').hidden = true; $('accept').hidden = false; $('sub').textContent = 'A FRIEND WANTS TO WRECK YOUR CAR.'; } else { $('friends').hidden = !CANNET; $('go').hidden = false; $('accept').hidden = true; $('sub').textContent = 'TWENTY RACERS. ONE CROSSING. NO BRIDGE.'; } menu.seen = 1; }
function pause(v) { if (v === paused) return; paused = v; $('pause').classList.toggle('show', v); $('pAgain').hidden = NET.on; $('pNote').textContent = NET.on ? 'The race goes on without you.' : ''; inp.key = {}; inp.on = false; inp.steer = inp.pedal = 0; pid = ped = null; knob.style.display = 'none'; if (v) { SND.engine(pick === 'bike' ? 'bike' : 'car', 0, false); SND.rocket(false); } if (me && phase !== 'card') playing(!v); }
function firstGo() { if (!hold) return; hold = false; SND.wake(); playing(true); $('hint').innerHTML = HOW(); }
const bar = n => '<s>' + '<u></u>'.repeat(n) + '</s>';
function rides() { document.querySelectorAll('.cars').forEach(e => e.innerHTML = ['car', 'rocket', 'bike'].map(k => `<button data-k="${k}" class="${k === pick ? 'on' : ''}" aria-pressed="${k === pick}"><b>${KIND[k].name}</b><i>${KIND[k].tag}</i>${['SPEED', 'BENDS', 'TOUGH'].map((n, i) => `<em>${n}${bar(KIND[k].bars[i])}</em>`).join('')}</button>`).join('')); }
document.addEventListener('click', e => { const b = e.target.closest('.cars button'); if (!b) return; pick = b.dataset.k; store.pick = pick; save(); rides(); if (NET.on) { if (NET.host) { const s = NET.seats[seatOf(NET.tag)]; if (s) s.k = pick; roster(); } else hi(); } });
function goRace(humans, seed) {
  start(humans, seed); me = cars[NET.on ? NET.my : 0]; me.ctl = 'me'; phase = 'count'; count = 2.4; cSnap = true; watch = null; for (const c of cars) if (NET.on && c !== me) { c.ctl = NET.host && !NET.seats[c.i] ? 'bot' : 'net'; const s = NET.seats[c.i]; if (s) { c.f.n = (s.name || 'PLAYER ' + (c.i + 1)).toUpperCase(); tagCar(c, c.f.n, SEAT[c.i].c); } } me.f.n = 'YOU';
  $('rk').style.display = me.f.k === 'rocket' ? '' : 'none'; screen('race'); $('hint').innerHTML = HOW(); clearTimeout(goRace.h); if ((store.n | 0) < 4) { $('hint').classList.add('show'); goRace.h = setTimeout(() => $('hint').classList.remove('show'), 6500); } store.n = (store.n | 0) + 1; save(); note('start', me.f.k + (NET.on ? '-net' : ''));
}
const HOW = () => COARSE ? 'LEFT THUMB STEERS. RIGHT THUMB IS THE PEDALS.<br>BRAKE FOR THE BENDS.' : 'ARROWS OR WASD. ' + (me.f.k === 'rocket' ? 'SHIFT BURNS. ' : '') + 'BRAKE FOR THE BENDS.';
const solo = () => { SND.wake(); goRace([pick, 0, 0, 0]); }, ord = n => n + (n % 10 === 1 && n !== 11 ? 'ST' : n % 10 === 2 && n !== 12 ? 'ND' : n % 10 === 3 && n !== 13 ? 'RD' : 'TH'), PRIZE = [1000, 700, 500, 350, 250, 180, 120, 80, 60, 50, 40, 30, 25, 20, 15, 10, 10, 5, 5, 5];
function finish() {
  ranks(); phase = 'card'; const place = me.last ? 1 : me.rank, tot = (me.dead ? 0 : PRIZE[place - 1]) + loot.cash, k = 'best_' + me.f.k, best = store[k] || 0, nw = tot > best; if (nw) store[k] = tot; save(); note(me.dead ? 'wrecked' : 'finish', place); me.done = place; if (place === 1) cg(s => s.game.happytime());
  const line = me.last ? 'Nineteen wrecks and one engine still running. That is one way to win.' : me.dead ? (me.f.k === 'bike' ? 'They said a motorbike was a bad idea. They were right.' : me.lap < 1 ? 'Never saw it coming, folks. Everybody else did.' : 'Went in at full noise and came out in several pieces.') : place === 1 ? 'Six laps, twelve crossings, and still rolling. More or less.' : 'Still rolling at the flag, and out here that counts for something.';
  $('cHead').textContent = me.dead ? 'WRECKED, LAP ' + (me.lap + 1) : me.last ? 'LAST ONE RUNNING' : ord(place) + ' PLACE'; $('cSay').textContent = line; const L = [['Prize money', '£' + (me.dead ? 0 : PRIZE[place - 1])], ['Cars jumped', loot.jumped], ['Rivals wrecked', loot.wrecks], ['Crossings threaded', loot.thread]];
  $('cLines').innerHTML = (NET.on ? [] : L).map(([a, b]) => `<div class="ln"><span>${a}</span><b>${b}</b></div>`).join('') + `<div class="ln t"><span>TAKE HOME</span><b>£${tot}</b></div>` + (NET.on ? '' : `<div class="ln"><span>${nw && best ? 'New best! Was' : 'Best in this ride'}</span><b>£${nw && best ? best : store[k] || 0}</b></div>`);
  screen('card'); $('card').classList.toggle('net', NET.on); lobby(); rides(); SND.engine(me.f.k === 'bike' ? 'bike' : 'car', 0, false); SND.rocket(false);
}
// The lobby, and the friends' table on the result card
function lobby() {
  cgRoom();
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  if (phase === 'card') {
    const net = NET.on, T = $('cTable'); T.textContent = ''; $('again').textContent = !net ? 'AGAIN' : NET.racing ? 'STILL RACING' : NET.ready[NET.tag] ? NET.host ? 'START NOW' : 'READY' : 'AGAIN'; $('again').disabled = net && (NET.racing || NET.ready[NET.tag] && !NET.host);
    if (net) { [0, 1, 2, 3].sort((a, b) => cars[a].rank - cars[b].rank).forEach(i => NET.seats[i] && cars[i].f.hum && T.append((() => { const c = cars[i], r = mk('div', 'ln'), a = mk('span', '', (c.dead ? '' : ord(c.rank) + ' ') + (c === me ? 'YOU' : c.f.n)), b = mk('b', '', (c.dead ? 'WRECKED ' + ord(c.rank) : c.finT || !NET.racing ? 'HOME' : 'LAP ' + (c.lap + 1)) + (NET.wins[i] ? '  ★' + NET.wins[i] : '')); r.append(a, b); return r; })())); const w = NET.seats.filter(s => s && s.tag !== NET.tag && !NET.ready[s.tag]).map(s => s.name || 'your friend'); $('cWait').textContent = NET.racing ? 'Watching ' + (eye() ? eye().f.n : '') + '. Pick a ride for the next one.' : NET.ready[NET.tag] && w.length ? 'Waiting for ' + w.join(' and ') + '.' : ''; } else $('cWait').textContent = '';
    return;
  }
  if (!$('lobby').classList.contains('show')) return; const n = NET.seats.filter(Boolean).length, line = NET.ws && NET.ws.readyState === 1;
  $('lh').textContent = NET.full ? "CAN'T JOIN" : !line ? 'CONNECTING' : !NET.joined ? 'FINDING THE RACE' : n > 1 ? n + ' DRIVERS IN' : 'INVITE FRIENDS';
  $('lp').textContent = NET.full || (!line ? 'Hold on a moment.' : !NET.joined ? 'Your friend needs this page open on their phone.' : NET.late ? 'A race is on. You are in the next one.' : NET.host ? n > 1 ? 'Rivals fill the other places, up to twenty.' : 'Send the link, up to three friends. Tap it and they are in.' : 'Waiting for the host to start.');
  const ul = $('seats'); ul.textContent = ''; NET.seats.forEach((s, i) => { if (!NET.joined) return; const li = mk('div', 'ln'), a = mk('span', '', s ? (s.name || 'Player ' + (i + 1)) + (s.tag === NET.tag ? ' (you)' : '') : 'Empty seat'), d = mk('i', 'dot'); d.style.background = SEAT[i].c; if (!s) li.style.opacity = .45; a.prepend(d); li.append(a, mk('b', '', s ? KIND[s.k || 'car'].name + (NET.wins[i] ? '  ★' + NET.wins[i] : '') : '')); ul.append(li); });
  $('share').hidden = $('copy').hidden = !NET.joined || n > 3 || !linkTo(); $('link').hidden = $('share').hidden; if ($('link').value !== linkTo()) $('link').value = linkTo(); $('begin').hidden = !NET.host; $('begin').disabled = !line || n < 2;
}
// ---- the loop
function step(dt) {
  T += dt; const b0 = Math.ceil(count / .8);
  if (phase === 'count') { count = NET.racing ? (NET.T0 - netNow()) / 1000 : count - dt; const b = Math.ceil(count / .8); if ((b !== b0 || !said.c) && b <= 3 && count > 0) { said.c = 1; call(b, '', 0, .7); SND.tone(330, .2, .12); } clock = -count; if (count <= 0) { phase = 'race'; call('GO!', '', 0, .7); SND.horn(); } }
  else clock = NET.racing ? (netNow() - NET.T0) / 1000 : clock + dt;
  for (const c of cars) if (c.back && c.dead && T > c.back && own(c) && !(me && phase === 'card' && !NET.racing)) revive(c);
  for (let k = 0, d = dt * pace() / 2; k < 2; k++) { for (const c of cars) if (phase !== 'count' || own(c)) own(c) ? drive(c, d) : netStep(c, d); contacts(); }   // two short steps: at this speed one long one could jump through a car if (phase === 'race') lastOne();
  if (phase === 'menu' && (T > 100 || cars.filter(c => !c.dead).length < 5)) start(null);
}
let lt = 0, acc = 0, fT = 0, fN = 0, fps = 60, lowT = 0, lobT = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = Math.min(.12, (t - lt) / 1000 || .016); lt = t; fT += raw; fN++; if (fT > 1) { fps = Math.round(fN / fT); fT = fN = 0; $('fps').textContent = fps + ' fps, sharpness ' + ratio.toFixed(1) + ', ' + ren.info.render.calls + ' draws, ' + (ren.info.render.triangles / 1000 | 0) + 'k triangles'; lowT = fps < 48 ? lowT + 1 : 0; if (lowT > 2 && ratio > 1) { ratio = Math.max(1, ratio - .3); ren.setPixelRatio(ratio); size(); lowT = 0; } }
  if (!paused || NET.on) tick(raw); if (!window.NODRAW) ren.render(scene, cam);
}
function tick(raw) {
  if (slowT > 0) { slowT -= raw; if (slowT <= 0) slow = 1; } const dt = hold ? 0 : raw * slow; acc += dt; let n = 0; while (acc >= 1 / 60 - 1e-9 && n++ < 8) { for (const c of cars) c.was = [c.x, c.y, c.z, c.h]; step(1 / 60); acc -= 1 / 60; } if (n > 8) acc = 0;
  // the picture sits between two physics steps, so 75, 144 and 165 Hz screens are as smooth as 60
  const f = clamp(acc * 60, 0, 1), now4 = cars.map(c => [c.x, c.y, c.z, c.h]); cars.forEach((c, i) => { const w = c.was, q = now4[i]; if (!w || Math.abs(w[0] - q[0]) + Math.abs(w[2] - q[2]) > 4) return; c.x = lerp(w[0], q[0], f); c.y = lerp(w[1], q[1], f); c.z = lerp(w[2], q[2], f); c.h = w[3] + angd(q[3] - w[3]) * f; });
  look(hold ? raw : dt); draw(dt); cars.forEach((c, i) => [c.x, c.y, c.z, c.h] = now4[i]); if (callT > 0) { callT -= raw; if (callT <= 0) $('call').classList.remove('show'); }
  if (NET.on) { sendState(); hostWatch(); lobT += raw; if (lobT > .5) { lobT = 0; if (phase === 'card') { ranks(); lobby(); } } }
  if (me && (phase === 'race' || phase === 'count')) { hud(); SND.engine(me.f.k === 'bike' ? 'bike' : 'car', clamp((me.u || 0) / me.K.top * .8 + me.thr * .2, 0, 1.3), !me.dead); SND.rocket(me.burn > 0); if (endT > 0 && phase === 'race') { endT -= raw; if (endT <= 0) finish(); } }
}
// ---- input: left thumb steers, right thumb works the lever
let pid = null, ped = null, ax = 0; const cv = $('c'), knob = $('knob');
cv.addEventListener('pointerdown', e => { SND.wake(); firstGo(); if (pid !== null || !me || phase === 'card') return; pid = e.pointerId; ax = e.clientX; inp.on = true; inp.steer = 0; try { cv.setPointerCapture(pid); } catch (x) {} knob.style.display = 'block'; knob.style.left = ax + 'px'; knob.style.top = e.clientY + 'px'; });
cv.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; let d = e.clientX - ax; const m = 58; if (d > m) { ax += d - m; d = m; } if (d < -m) { ax += d + m; d = -m; } inp.steer = Math.abs(d) < 4 ? 0 : d / m; knob.style.left = e.clientX + 'px'; knob.style.top = e.clientY + 'px'; });
const up = e => { if (e.pointerId !== pid) return; pid = null; inp.on = false; inp.steer = 0; knob.style.display = 'none'; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
const lever = e => { const r = $('ped').getBoundingClientRect(), y = (e.clientY - r.top) / r.height; inp.pedal = y < .56 ? clamp((.58 - y) / .42, 0, 1) : y > .68 ? -clamp((y - .66) / .2, 0, 1) : 0; };
$('ped').addEventListener('pointerdown', e => { e.preventDefault(); SND.wake(); firstGo(); if (ped !== null) return; ped = e.pointerId; try { $('ped').setPointerCapture(ped); } catch (x) {} lever(e); }); $('ped').addEventListener('pointermove', e => { if (e.pointerId === ped) lever(e); });
for (const n of ['pointerup', 'pointercancel']) $('ped').addEventListener(n, e => { if (e.pointerId === ped) { ped = null; inp.pedal = 0; } });
$('burn').addEventListener('pointerdown', e => { e.preventDefault(); inp.burn = true; setTimeout(() => inp.burn = false, 120); });
addEventListener('keydown', e => { if (e.target.id === 'name') return; if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && me && (phase === 'race' || phase === 'count') && !hold) return pause(!paused); if (paused) { if (e.code === 'Enter' && !e.target.closest('button')) pause(false); return; } if (hold) firstGo(); inp.key[e.code] = true; if (me && phase !== 'card' && /Arrow|Space/.test(e.code)) e.preventDefault(); if (e.code === 'Enter' && phase === 'card' && !e.target.closest('button')) $('again').click(); });
addEventListener('keyup', e => inp.key[e.code] = false); addEventListener('blur', () => inp.key = {}); addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) { NET.away = now(); if (me && !NET.on && !hold && (phase === 'race' || phase === 'count')) pause(true); SND.engine(pick === 'bike' ? 'bike' : 'car', 0, false); SND.rocket(false); } else backAgain(); });
// ---- buttons
const saveName = () => { store.name = cleanName($('name').value); save(); }; $('name').value = store.name || ''; $('name').onchange = saveName;
$('go').onclick = () => { saveName(); solo(); }; $('friends').onclick = () => { SND.wake(); saveName(); note('invite', 'open'); openRoom('DD' + rid(6), true); screen('lobby'); lobby(); rides(); }; $('accept').onclick = () => { SND.wake(); saveName(); openRoom(INVITED, false); screen('lobby'); lobby(); rides(); };
$('begin').onclick = () => { SND.wake(); callRace(); }; $('lback').onclick = $('back').onclick = $('pMenu').onclick = menu; $('quit').onclick = () => pause(true); $('pGo').onclick = () => { SND.wake(); pause(false); }; $('pAgain').onclick = solo; document.querySelectorAll('.snd').forEach(e => e.onclick = () => { store.mute = !store.mute; save(); SND.wake(); sound(); }); $('again').onclick = () => NET.on ? pressAgain() : solo();
const copied = async () => { try { await navigator.clipboard.writeText(linkTo()); $('copy').textContent = 'COPIED'; } catch (e) { $('link').select(); } setTimeout(() => $('copy').textContent = 'COPY LINK', 1600); };
$('copy').onclick = copied; $('share').onclick = async () => { note('invite', 'share'); if (!navigator.share) return copied(); try { await navigator.share({ title: "Demolition Derby '76", text: 'Race me. Mind the crossing:', url: linkTo() }); } catch (e) { if (e && e.name !== 'AbortError') copied(); } };
$('tuneB').onclick = () => $('tune').classList.toggle('show');
$('tuneIn').innerHTML = [['pace', 'Speed (solo)', .7, 1.4], ['steer', 'Steering power', .5, 1.6], ['help', 'Steering help', 0, 1], ['cam', 'Camera distance', .7, 1.6], ['turn', 'Look at traffic', 0, 30], ['rivals', 'Rival speed', .8, 1.1]].map(([k, n, a, b]) => `<label><span>${n}</span><input type="range" id="t_${k}" min="${a}" max="${b}" step="${(b - a) / 20}" value="${TUNE[k]}"><output>${(+TUNE[k]).toFixed(1)}</output></label>`).join('');
$('tuneIn').oninput = e => { const k = e.target.id.slice(2); TUNE[k] = +e.target.value; e.target.nextElementSibling.textContent = TUNE[k].toFixed(1); save(); };
function joinRoom(code) { leaveRoom(); idle(); openRoom(code, false); screen('lobby'); lobby(); rides(); }
if (PORTAL) { $('name').hidden = true; window.onCG = () => { sound(); cg(s => s.game.addSettingsChangeListener(sound)); cg(s => s.game.addJoinRoomListener(p => { const c = String(p && p.room || '').toUpperCase(); if (/^DD[A-Z0-9]{6}$/.test(c)) joinRoom(c); })); Promise.resolve(cg(s => s.user && s.user.getUser())).then(u => { if (u && u.username) { store.name = cleanName(u.username); if (NET.on && !NET.host) hi(); } }, () => {}); cg(s => s.game.loadingStop()); }; if (window.CGSDK) window.onCG(); }
menu(); sound(); requestAnimationFrame(frame);
if (PORTAL && okCode && !LOCAL) joinRoom(INVITED); else if (PORTAL && cg(s => s.game.isInstantMultiplayer)) $('friends').click();
else if (PORTAL && !store.n) { hold = true; goRace([pick, 0, 0, 0]); $('hint').innerHTML = COARSE ? 'PUSH THE LEVER UP TO START' : 'PRESS <span style="color:#F2C54B">↑</span> OR <span style="color:#F2C54B">W</span> TO START'; clearTimeout(goRace.h); goRace.h = setInterval(() => { if (hold) return; clearInterval(goRace.h); goRace.h = setTimeout(() => $('hint').classList.remove('show'), 6500); }, 200); }   // a newcomer lands on the grid, not in a menu

