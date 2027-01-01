
// ============================================================ RACING FRIENDS
// The room, seats, shared clock and change of host follow Snow Cross. Same relay as Heavy Carat (600 characters a message, nothing
// stored). Codes here are DD plus 6, so they cannot meet Heavy Carat's 5, Snow Cross's 6 or One War's 7.
// Each phone runs its own car, the host's phone also runs the rivals, and every hard hit is sent to whoever runs the other car.
const VER = 5, QS = new URLSearchParams(location.search), LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), CANNET = LOCAL || /(^|\.)(khalifa\.games|crazygames\.com)$/.test(location.hostname);
const RELAY = LOCAL && QS.get('relay') || 'wss://belt-relay.calhalla.workers.dev/room/', LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', rid = n => { let c = ''; while (n--) c += LETTERS[Math.random() * LETTERS.length | 0]; return c; };
const RUDE = /f+u+c?k|sh[i1]t|c+u+n+t|n[i1]+g+[ae3]|f[a4]g|b[i1]tch|wank|tw[a4]t|r[e3]t[a4]rd|sp[a4]st|p[a4]k[i1]|n[a4]z[i1]|h[i1]tl|r[a4]p[i1e3]|p[o0]rn|s[e3]x|d[i1]ck|c[o0]ck|pen[i1]s|vag[i1]n|slut|wh[o0]r|p[e3]d[o0]/i, cleanName = s => { const n = String(s || '').replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 10); return RUDE.test(n.replace(/[ '\-]/g, '')) ? '' : n; }, num = (v, a, b) => { v = +v; return isFinite(v) ? clamp(v, a, b) : 0; }, now = () => performance.now(), netNow = () => now() + NET.off;
const NET = { pub: false, auto: 0, on: false, host: false, ws: null, code: '', tag: rid(8), seats: [null, null, null, null], my: 0, ep: 0, hostTag: '', heard: 0, off: 0, rtt: 1e9, to: 0, tries: 0, racing: false, no: 0, sentAt: 0, tick: 0, wins: [0, 0, 0, 0], ready: {}, joined: false, away: 0, adopt: 0, order: null, full: '' };
const seatOf = tag => NET.seats.findIndex(s => s && s.tag === tag), kindOk = k => KIND[k] ? k : 'car';
function nsend(o) { const w = NET.ws; if (!w || w.readyState !== 1) return; const s = JSON.stringify(o); if (s.length <= 600) { try { w.send(s); } catch (e) {} } else console.error('message too long', o.t, s.length); }
function connect() {
  clearTimeout(NET.to); const old = NET.ws; NET.ws = null; if (old) { old.onclose = null; try { old.close(); } catch (e) {} } if (!NET.on) return; let ws; try { ws = new WebSocket(RELAY + NET.code); } catch (e) { return retry(); }
  NET.ws = ws; ws.onopen = () => { NET.tries = 0; NET.heard = now(); hi(); if (NET.host) roster(); lobby(); }; ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } try { onNet(m); } catch (e) { console.error(e); } }; ws.onclose = () => { if (NET.ws === ws) { NET.ws = null; lobby(); retry(); } };
}
function retry() { NET.tries++; clearTimeout(NET.to); NET.to = setTimeout(connect, Math.min(5000, 500 * NET.tries)); }
const hi = () => nsend({ t: 'hi', g: NET.tag, n: store.name || '', k: pick, l: lookOf(pick), v: VER, e: NET.ep });
function roster() { nsend({ t: 'r', e: NET.ep, g: NET.tag, v: VER, q: NET.seats.map(s => s ? [s.tag, s.name, s.k, s.l | 0] : 0), tk: NET.tk, pb: NET.pub ? 1 : 0, au: NET.auto ? Math.max(0, I(NET.auto - now())) : 0, w: NET.wins, on: NET.racing ? 1 : 0, y: NET.seats.map(s => s && NET.ready[s.tag] ? 1 : 0) }); lobby(); }
function openRoom(code, host) { Object.assign(NET, { on: true, host, code, seats: [null, null, null, null], my: 0, ep: 0, hostTag: host ? NET.tag : '', wins: [0, 0, 0, 0], ready: {}, joined: host, racing: false, off: 0, rtt: 1e9, heard: now(), adopt: 0, order: null, full: '', late: false, tk: host ? tkPick : 0, pub: false, auto: 0 }); if (host) NET.seats[0] = { tag: NET.tag, name: store.name || '', k: pick, l: lookOf(pick), at: now() }; connect(); }
function leaveRoom() { if (NET.on) { nsend({ t: 'bye', g: NET.tag }); cgLeft(); } const wasHost = NET.host; NET.on = NET.host = NET.joined = NET.racing = false; NET.order = null; clearTimeout(NET.to); const w = NET.ws; NET.ws = null; if (NET.pub && wasHost) shut(); NET.pub = false; if (w) { w.onclose = null; setTimeout(() => { try { w.close(); } catch (e) {} }, 150); } }
function toBot(c) { if (c && c !== me && c.ctl === 'net') { c.ctl = 'bot'; c.net = null; c.stuck = c.off = c.rev = 0; } }
function dropSeat(i) { if (i < 0 || !NET.seats[i]) return; const who = NET.seats[i]; NET.seats[i] = null; delete NET.ready[who.tag]; NET.wins[i] = 0; if (NET.racing) toBot(cars[i]); roster(); allReady(); }
function takeHost() { NET.host = true; if (NET.pub && !NET.racing) NET.auto = now() + 8000; NET.ep++; NET.hostTag = NET.tag; if (NET.racing) cars.forEach((c, i) => { if (!NET.seats[i]) toBot(c); }); roster(); }
function onNet(m) {
  const d = m.d, t = now(); if (m.t === 'join') { if (NET.host) roster(); else hi(); return; }
  if (m.t === 'leave') { const s = NET.seats.find(q => q && q.id === m.id); if (s) s.lost = t; return; } if (!d || typeof d !== 'object') return;
  const i = typeof d.g === 'string' ? seatOf(d.g) : NET.seats.findIndex(q => q && q.id === m.f), seat = NET.seats[i]; if (seat) { seat.id = m.f; seat.at = t; seat.lost = 0; } if (d.g === NET.hostTag || seat && seat.tag === NET.hostTag) NET.heard = t;
  if (d.t === 'r') {                                // the host says who is here
    if (NET.host && !(d.e > NET.ep || d.e === NET.ep && String(d.g) < NET.tag)) return; if (d.e < NET.ep || !Array.isArray(d.q)) return; if (d.v !== VER) { NET.full = 'You two have different versions. Reload the page, both of you.'; return lobby(); }
    const was = NET.host, prev = NET.seats; NET.host = false; NET.ep = d.e | 0; NET.hostTag = String(d.g).slice(0, 12); NET.heard = t;
    NET.seats = [0, 1, 2, 3].map(k => { const q = d.q[k]; if (!Array.isArray(q)) return null; const tag = String(q[0]).slice(0, 12), o = prev.find(z => z && z.tag === tag); return { ...(o || { at: t }), tag, name: cleanName(q[1]), k: kindOk(q[2]), l: q[3] & 15 }; }); NET.tk = TRACKS[d.tk] ? d.tk : 0; NET.pub = !!d.pb; NET.auto = d.au ? t + num(d.au, 0, 6e4) : 0;
    const h = seatOf(NET.hostTag); if (h >= 0) NET.seats[h].id = m.f; NET.wins = [0, 1, 2, 3].map(k => num((d.w || [])[k], 0, 999)); NET.ready = {}; NET.seats.forEach((s, k) => { if (s && (d.y || [])[k]) NET.ready[s.tag] = 1; });
    if (was && NET.racing) { cars.forEach(c => { if (c !== me) c.ctl = 'net'; }); NET.adopt = t + 900; }
    const my = seatOf(NET.tag); if (my < 0) { hi(); return; } if (!NET.joined) { NET.joined = true; note('joined'); SND.tone(660, .2, .08, 'triangle'); } if (!NET.racing) NET.my = my; NET.late = d.on && !NET.racing; lobby(); return;
  }
  if (d.t === 'q') { if (d.g2 !== NET.tag) return; const rt = t - d.a; NET.rtt *= 1.05; if (rt >= 0 && rt < NET.rtt) { NET.rtt = rt; NET.off = d.b - (d.a + t) / 2; } return; }      // clocks: trust the quickest reply
  if (d.t === 's') return onState(d, i, t); if (d.t === 'h') return onHit(d); if (d.t === 'k') { if (NET.racing && d.n === NET.no) { const c = cars[d.i | 0]; if (c && d.b === NET.my) credit(c); } return; }
  if (d.t === 'full' && d.g2 === NET.tag) { NET.full = 'That race already has four players.'; return lobby(); }
  if (d.t === 'go') { if (NET.host || String(d.g) !== NET.hostTag || !NET.joined) return; return startRace(d); }
  if (d.t === 'e') { if (NET.host || String(d.g) !== NET.hostTag || d.n !== NET.no || !Array.isArray(d.o)) return; return raceOver(d.o); }
  if (!NET.host) return;
  if (d.t === 'hi') { const tag = String(d.g || '').slice(0, 12); if (!tag) return; if (d.v !== VER) { roster(); return; } let k = seatOf(tag); if (k < 0) { k = NET.seats.findIndex((s, n) => !s && !(NET.racing && cars[n].f.hum)); if (k < 0) k = NET.seats.findIndex(s => !s); if (k < 0) { nsend({ t: 'full', g2: tag }); return; } NET.seats[k] = { tag, id: m.f, at: t, late: NET.racing }; NET.wins[k] = 0; if (NET.pub && NET.auto) NET.auto = Math.max(now() + 4000, Math.min(NET.auto, now() + 8000)); SND.tone(660, .2, .08, 'triangle'); buzz(40); note('players', NET.seats.filter(Boolean).length); } NET.seats[k].name = cleanName(d.n); NET.seats[k].k = kindOk(d.k); NET.seats[k].l = d.l & 15; roster(); }
  else if (d.t === 'p') nsend({ t: 'q', g: NET.tag, g2: String(d.g).slice(0, 12), a: +d.a || 0, b: Math.round(t * 10) / 10 });
  else if (d.t === 'bye') dropSeat(i); else if (d.t === 'y' && seat) { NET.ready[seat.tag] = 1; roster(); allReady(); }
}
// A car on the wire: number, place, heading, speed, turning, height, climb, flags, health, distance, lever, time finished or wrecked
const I = Math.round, pack = c => [c.i, I(c.x * 20), I(c.z * 20), I(angd(c.h) * 200), I(c.vx * 10), I(c.vz * 10), I(c.w * 20), I(c.y * 20), I(c.vy * 10), (c.air ? 1 : 0) | (c.dead ? 2 : 0) | (c.burn > 0 ? 4 : 0) | (c.ghost > 0 ? 8 : 0) | (c.finT ? 16 : 0), I(c.hp), I(c.prog * 2), I(c.steer * 20), c.finT || c.dead ? I((c.finT || c.deadT) * 100) : 0];
function sendState() {
  const t = now(); if (!NET.racing || phase === 'count' && clock < -.2 || t - NET.sentAt < 78) return; NET.sentAt = t; if (NET.adopt) { if (t < NET.adopt) return; NET.adopt = 0; }
  NET.tick++; const mine = cars.filter(c => c !== me && own(c)), some = mine.filter((c, n) => n % 2 === NET.tick % 2); const all = [me, ...some].map(pack), k = I(netNow() - NET.T0); for (let i = 0; i < all.length; i += 8) nsend({ t: 's', n: NET.no, k, r: all.slice(i, i + 8) });
}
function onState(d, from, t) {
  if (!NET.racing || d.n !== NET.no || from < 0 || !Array.isArray(d.r)) return; const byHost = NET.seats[from].tag === NET.hostTag, late = clamp((netNow() - NET.T0 - num(d.k, 0, 9e5)) / 1000, 0, .5);
  for (const q of d.r.slice(0, 12)) {
    if (!Array.isArray(q)) continue; const c = cars[q[0] | 0]; if (!c) continue; const mine = c.i === from; if (!mine && !byHost) continue;
    const n = { x: num(q[1] / 20, -200, 200), z: num(q[2] / 20, -200, 200), h: num(q[3] / 200, -4, 4), vx: num(q[4] / 10, -60, 60), vz: num(q[5] / 10, -60, 60), w: num(q[6] / 20, -8, 8), y: num(q[7] / 20, 0, 40), vy: num(q[8] / 10, -40, 40), air: q[9] & 1, burn: q[9] & 4, ghost: q[9] & 8, steer: num(q[12] / 20, -1.2, 1.2), at: t }, tm = num(q[13] / 100, 0, 9e3), prog = num(q[11] / 2, -90, 9e3);
    if (c === me) { if (byHost && !mine && NET.adopt) { NET.adopt = 0; Object.assign(c, { x: n.x, z: n.z, h: n.h, vx: n.vx, vz: n.vz, y: n.y, vy: n.vy, air: !!n.air, prog, hp: num(q[10], 0, 200), ghost: 1.5 }); locate(c, wrapS(prog + startS(c))); if (q[9] & 2) { c.deadT = tm; wreck(c); } } continue; }
    if (mine) { c.seen = t; if (c.ctl === 'bot' && !NET.seats[from].late) c.ctl = 'net'; } else if (t - (c.seen || -1e9) < 1500 && NET.seats[c.i]) continue; if (c.ctl !== 'net') continue;
    for (let l = late; l > 0; l -= 1 / 60) carry(n, Math.min(l, 1 / 60) * PACE);                                      // bring it up to now
    const far = !c.net || Math.hypot(c.x - n.x, c.z - n.z) > 9; c.ex = far ? 0 : c.x - n.x; c.ez = far ? 0 : c.z - n.z; c.ey = far ? 0 : c.y - n.y; c.eh = far ? 0 : angd(c.h - n.h); c.net = n; c.hp = num(q[10], 0, 200); c.eng = Math.max(.3, c.hp / c.K.hp); c.prog = prog; c.lap = Math.max(0, Math.floor(prog / LEN));
    if (q[9] & 16 && !c.finT) c.finT = tm || .01; if (q[9] & 2 && !c.dead) { c.deadT = tm || .01; wreck(c); } else if (!(q[9] & 2) && c.dead) revive(c);
  }
}
const startS = c => wrapS(c.s - c.prog);
function carry(n, d) { n.h += n.w * d; const k = n.air ? 0 : n.w * d * .9, cs = Math.cos(k), sn = Math.sin(k), vx = n.vx; n.vx = vx * cs - n.vz * sn; n.vz = vx * sn + n.vz * cs; n.x += n.vx * d; n.z += n.vz * d; if (n.air) { n.vy -= G * d; n.y += n.vy * d; } const r = rampAt(n.x, n.z), g = r ? r.y : 0; if (!n.air || n.y <= g) { n.y = g; n.air = 0; n.vy = 0; } }
function netStep(c, d) {                             // somebody else's car: carry on from the last word, and ease out any error
  const n = c.net; if (!n) return; if (now() - n.at < 900) carry(n, d); else { n.vx *= .95; n.vz *= .95; } const e = Math.exp(-9 * d), was = c.air; c.ex *= e; c.ez *= e; c.ey *= e; c.eh *= e;
  c.x = n.x + c.ex; c.z = n.z + c.ez; c.y = Math.max(0, n.y + c.ey); c.h = n.h + c.eh; c.vx = n.vx; c.vz = n.vz; c.vy = n.vy; c.w = n.w; c.air = !!n.air; c.airT = c.air ? (c.airT || 0) + d : 0; c.steer += (n.steer - c.steer) * Math.min(1, 12 * d); c.burn = n.burn ? .5 : 0; c.ghost = n.ghost ? .2 : 0; c.u = c.vx * Math.cos(c.h) + c.vz * Math.sin(c.h);
  const r = rampAt(c.x, c.z); if (c.air && !was) { c.airT = 0; spin(c, c.u); } else if (c.air) roll(c); else { if (was) land(c); c.lastR = r; c.tw = (c.tw || 0) + ((r && r.r.k === 't' ? lean(r) : 0) - (c.tw || 0)) * Math.min(1, 16 * d); } const p = c.air ? clamp(Math.atan2(c.vy, Math.max(8, Math.hypot(c.vx, c.vz))) * .8, -.5, .5) : r ? r.sl * Math.cos(c.h - Math.atan2(r.dz, r.dx)) : 0; c.pitch += (p - c.pitch) * Math.min(1, (c.air ? 4 : 16) * d); if (was && !c.air && !c.dead) dust(c.x, c.z, c.vx, c.vz, 6); else if (!c.dead && c.u > 14 && Math.random() < d * 8) dust(c.x - Math.cos(c.h) * 1.5, c.z - Math.sin(c.h) * 1.5, c.vx, c.vz, 1);
  locate(c, c.s);
}
function locate(c, s) { let bs = 0, bd = 1e9; for (let o = -12; o <= 12; o += .75) { const p = at(s + o), D = (p.x - c.x) ** 2 + (p.z - c.z) ** 2; if (D < bd) { bd = D; bs = o; } } c.s = wrapS(s + bs); const p = at(c.s); c.d = (c.x - p.x) * -p.dz + (c.z - p.z) * p.dx; }
function tellHit(v, by, jx, jz, w, p, nx, nz) { if (NET.racing) nsend({ t: 'h', n: NET.no, i: v.i, b: by.i, j: [I(jx * 10), I(jz * 10), I(w * 20)], p: I(p * 10), d: [I(nx * 100), I(nz * 100)] }); }
function onHit(d) {                                  // another phone saw a car of ours take a hit. If we felt it too, it is already done
  const c = cars[d.i | 0], o = cars[d.b | 0], t = now(); if (!NET.racing || d.n !== NET.no || !c || !o || !own(c) || !Array.isArray(d.j) || !Array.isArray(d.d) || t - (c.knock[o.i] || -1e9) < 420) return; c.knock[o.i] = o.knock[c.i] = t;
  const p = num(d.p / 10, 0, 90), nx = num(d.d[0] / 100, -1, 1), nz = num(d.d[1] / 100, -1, 1); c.vx += num(d.j[0] / 10, -45, 45); c.vz += num(d.j[1] / 10, -45, 45); c.w = clamp(c.w + num(d.j[2] / 20, -7, 7), -7, 7);
  const x = c.x + nx, z = c.z + nz; SND.crash(clamp(p / 40, 0, 1) * near(x, z)); scrap(x, .6, z, c.vx, c.vz, clamp(p / 2, 2, 12) | 0, [COL.chrome, 0x444444, COL.cream, COL.mustard]); if (c === me) { if (nx || nz) felt(o, p / 2, false); else call('LANDED ON', 'By ' + o.f.n, 1); } hurt(c, p, nx, nz, o);
}
// The host calls the race; every phone counts down to the same moment on the shared clock
function callRace() { if (!NET.host || NET.racing) return; NET.auto = 0; if (NET.pub) { NET.tk = Math.random() * TRACKS.length | 0; shut(); } const m = { t: 'go', g: NET.tag, n: (NET.no | 0) + 1, T: I(netNow() + 4200), s: Math.random() * 1e9 | 0, c: NET.seats.map(s => s ? s.k : 0), l: NET.seats.map(s => s ? s.l | 0 : 0), tk: NET.tk }; nsend(m); setTimeout(() => nsend(m), 400); startRace(m); }
function startRace(d) {
  const no = d.n | 0; if (NET.racing && NET.no === no || netNow() > d.T + 12000) return; NET.no = no; NET.my = Math.max(0, seatOf(NET.tag)); if (!Array.isArray(d.c) || !d.c[NET.my]) return; NET.ready = {}; NET.late = false; NET.order = null; NET.T0 = +d.T; NET.racing = false; NET.adopt = 0; NET.seats.forEach(s => s && (s.late = false)); NET.raced = NET.seats.filter(Boolean).map(s => s.tag);
  goRace([0, 1, 2, 3].map(i => d.c[i] ? kindOk(d.c[i]) : 0), d.s | 0, [0, 1, 2, 3].map(i => (d.l || [])[i] & 15), TRACKS[d.tk] ? d.tk : 0); NET.racing = true;
}
function allReady() { if (NET.host && !NET.racing && phase === 'card' && NET.seats.every(s => !s || NET.ready[s.tag])) callRace(); }
function pressAgain() { if (NET.racing) return; if (NET.ready[NET.tag]) { if (NET.host) callRace(); return; } NET.ready[NET.tag] = 1; if (NET.host) { roster(); allReady(); } else nsend({ t: 'y', g: NET.tag }); lobby(); }
function raceOver(o) { if (!NET.racing) return; ranks(); const ok = o.length === FIELD && new Set(o).size === FIELD && o.every(i => cars[i]); NET.order = ok ? o.map(i => i | 0) : null; NET.racing = false; if (NET.pub && NET.host) NET.auto = now() + 15000; ranks(); if (phase === 'race') { endT = -1; finish(); } else lobby(); }
function hostWatch() {                                // everybody home, or in pieces?
  if (!NET.host || !NET.racing || phase === 'count') return; const h = cars.filter(c => c.f.hum && (c === me || NET.seats[c.i])), alone = cars.filter(c => !gone(c)).length <= 1; if (!(alone || h.every(c => c.dead || c.finT)) || endT > 0) { NET.endAt = 0; return; } if (!NET.endAt) { NET.endAt = now() + 900; return; } if (now() < NET.endAt) return;
  NET.endAt = 0; ranks(); const o = [...cars].sort((a, b) => a.rank - b.rank).map(c => c.i); if (h.length > 1) NET.wins[o.find(i => cars[i].f.hum && NET.seats[i])]++; const m = { t: 'e', g: NET.tag, n: NET.no, o }; nsend(m); setTimeout(() => nsend(m), 500); raceOver(o); roster();
}
setInterval(() => {                                   // once a second: keep the line warm, notice who has gone
  if (!NET.on) return; const t = now(), live = NET.racing && phase !== 'count'; if (!NET.host) { if (!NET.joined || seatOf(NET.tag) < 0) hi(); nsend({ t: 'p', g: NET.tag, a: I(t * 10) / 10 }); }
  else { if (!live || (NET.beat = (NET.beat | 0) + 1) % 3 === 0) roster(); for (let i = 0; i < 4; i++) { const s = NET.seats[i]; if (!s || s.tag === NET.tag) continue; const quiet = t - s.at; if (live && quiet > 3500) toBot(cars[i]); if (quiet > (s.lost ? 20000 : 90000)) dropSeat(i); } }
  if (NET.host || !NET.joined || document.hidden || !NET.ws || t - (NET.woke || 0) < 4000) return; if (t - NET.heard > (live ? 4000 : 25000)) { const first = NET.seats.findIndex(s => s && s.tag !== NET.hostTag && (s.tag === NET.tag || t - s.at < 6000)); if (first === seatOf(NET.tag)) takeHost(); }
}, 1000);
function backAgain() { if (!NET.on) return; NET.woke = now(); if (!NET.ws || NET.ws.readyState > 1) connect(); else { hi(); if (NET.host) roster(); } if (NET.racing && !NET.host && now() - NET.away > 3000 && !done(me)) NET.adopt = now() + 900; }
// ---- open races: the site introduces strangers to each other's rooms (worker.js, /__bc). If nobody turns up in a few seconds the locals race you
const API = LOCAL ? QS.get('api') || '' : PORTAL ? 'https://khalifa.games/__bc' : '/__bc';
async function ask(path, body) { if (!API) throw 0; const c = new AbortController(), h = setTimeout(() => c.abort(), 5000); try { const r = await fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body), signal: c.signal } : { signal: c.signal }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(h); } }
const shut = () => { if (NET.code) ask('/shut', { c: NET.code }).catch(() => {}); };
function hostOpen() { openRoom('DD' + rid(6), true); NET.pub = true; NET.auto = now() + 11000; NET.told = 0; }
async function goOnline() {
  const me_ = goOnline.n = (goOnline.n | 0) + 1; leaveRoom(); NET.seek = true; screen('lobby'); lobby(); rides(); let c = null; try { c = (await ask('/find', { v: VER })).c; } catch (e) {} if (me_ !== goOnline.n || !NET.seek) return; NET.seek = false;
  if (!c) { hostOpen(); return lobby(); } openRoom(c, false); NET.pub = true; lobby(); setTimeout(() => { if (me_ === goOnline.n && NET.on && NET.code === c && !NET.joined) { leaveRoom(); hostOpen(); screen('lobby'); lobby(); } }, 5000);
}
function openTick() {                                // run twice a second while an open race is waiting
  if (!NET.pub || !NET.host || NET.racing || !NET.auto) return; const t = now(), n = NET.seats.filter(Boolean).length;
  if (t - (NET.told || 0) > 2500 && n < 4) { NET.told = t; const code = NET.code; ask('/open', { c: code, n, v: VER }).then(r => { if (r.c && NET.on && NET.pub && NET.host && !NET.racing && NET.code === code && NET.seats.filter(Boolean).length === 1 && phase !== 'race' && phase !== 'count') { const card = phase === 'card'; leaveRoom(); openRoom(r.c, false); NET.pub = true; if (card) idle(); screen('lobby'); lobby(); const c = r.c; setTimeout(() => { if (NET.on && NET.code === c && !NET.joined) { leaveRoom(); hostOpen(); screen('lobby'); lobby(); } }, 5000); } }, () => {}); }
  if (t > NET.auto) { // walked off after the last race? Then you are not in the next one. Nobody at all? Two more chances, then back to the menu
    if (phase === 'card') { const idle_ = s => s && !NET.ready[s.tag] && (NET.raced || []).includes(s.tag); if (NET.seats.every(s => !s || idle_(s))) { NET.idle = (NET.idle | 0) + 1; if (NET.idle > 2) return menu(); NET.auto = t + 15000; return; } NET.seats.forEach((s, i) => { if (idle_(s) && s.tag !== NET.tag) NET.seats[i] = null; }); }
    NET.idle = 0; callRace(); }
}
