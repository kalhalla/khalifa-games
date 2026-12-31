var $ = (q) => document.querySelector(q),
  {
    min: min13,
    max: max13,
    abs: abs10,
    hypot: hypot10,
    floor: floor9,
    ceil: ceil3,
    PI: PI11,
    sin: sin12,
    cos: cos12,
    round: round5,
  } = Math,
  esc = (t) => String(t).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  store = {
    get(k, d) {
      try {
        return JSON.parse(localStorage.getItem('redtonnage.' + k)) ?? d;
      } catch {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('redtonnage.' + k, JSON.stringify(v));
      } catch {}
    },
  },
  TEAL2 = '#23a895',
  RED3 = '#e2432a',
  CREAM3 = '#f3dfc4',
  INK2 = '#24161c',
  AMBER2 = '#f2a93b',
  bin = Uint8Array.from(atob(window.FLEETB), (c) => c.charCodeAt(0)).buffer;
window.FLEETB = '';
var view = createView($('#gl'), { pack: window.FLEETP, buffer: bin, poses: window.POSES }),
  snd = createSound(),
  music = createMusic(() => snd.ctx()),
  G = {
    s: null,
    mode: 'title',
    ai: [],
    sel: new Set(),
    clock: 0,
    acc: 0,
    tab: 'works',
    plan: null,
    box: !1,
    groups: {},
    pings: [],
    barks: [],
    speed: 1,
    level: store.get('level', 0),
    map: store.get('map', 0),
    alarms: [],
    aiming: !1,
    tour: 0,
    wits: store.get('wits', !0),
    last: null,
  },
  art = {};
function demo() {
  let s = createMatch({ map: G.map, seed: floor9(Math.random() * 1e6), fog: !1, tonnes: [1400, 1400] });
  for (let S of s.side) S.wits = 1;
  G.s = s;
  let c = [0, 0],
    bs = -1e9;
  for (let x = -44; x <= 44; x += 4)
    for (let y = -48; y <= 48; y += 4) {
      let q = min13(26, ...s.rocks.map((m) => hypot10(m[0] - x, m[1] - y) - m[2])) - hypot10(x, y) * 0.09;
      q > bs && ((bs = q), (c = [x, y]));
    }
  ((G.spot = c), (s.storm.next = 1e9));
  let lines = [
      ['rook', 'marine', 'goliath', 'jackal', 'rook', 'marine', 'kestrel', 'mantis'],
      ['rook', 'marine', 'anvil', 'jackal', 'mantis', 'marine', 'rook', 'harp'],
    ],
    send = (t, k2, d) => {
      let n = UNITS[k2].squad || 1,
        f2 = t ? 1 : -1,
        y0 = c[1] + (Math.random() - 0.5) * 30;
      for (let i = 0; i < n; i++) {
        let [x, y] = free(s, c[0] + f2 * (d + Math.random() * 7), y0 + i * 2.4, UNITS[k2].r),
          u = spawn(s, t, k2, x, y);
        ((u.hp *= 0.75 + 0.25 * Math.random()), order(s, [u.id], 'push', c[0] - f2 * 3, c[1] + (y - c[1]) * 0.6));
      }
    };
  for (let t of [0, 1]) for (let k2 of lines[t]) send(t, k2, 11);
  let next = 0,
    k = 0;
  ((G.ai = [
    {
      think(s2) {
        if (!(s2.time < next)) {
          next = s2.time + 1.1;
          for (let t of [0, 1]) {
            let L = s2.units.filter((u) => u.alive && u.team === t && !u.K.haul && hypot10(u.x - c[0], u.y - c[1]) < 80);
            L.length < 11 && send(t, lines[t][k++ % 8], 44);
            for (let u of L)
              u.order === 'idle' &&
                !u.target &&
                order(s2, [u.id], 'push', c[0] + (Math.random() - 0.5) * 14, c[1] + (Math.random() - 0.5) * 22);
          }
        }
      },
    },
  ]),
    G.sel.clear(),
    (G.mode = 'title'),
    view.setMatch(s),
    (view.lens = !0),
    view.jump(...titleAim(), view.portrait ? 132 : 100),
    ($('#title').hidden = !1),
    ($('#hud').hidden = !0));
}
function start(map = G.map, level = G.level) {
  ((G.map = map), (G.level = level), store.set('map', map), store.set('level', level));
  let H2 = HARD[level],
    s = createMatch({ map, seed: floor9(Math.random() * 1e6), tonnes: [1400, 1400], pace: [1, H2.pace] });
  ((G.s = s),
    wake(),
    (G.ai = [createAI(1, level)]),
    G.sel.clear(),
    (G.groups = {}),
    (G.plan = null),
    view.setGhost(null),
    (G.box = !1),
    (G.aiming = !1),
    (G.alarms = []),
    (G.barks = []),
    (G.pings = []),
    (G.saw = {}),
    (G.mode = 'play'),
    (G.endT = 0),
    (G.acc = 0),
    view.setMatch(s),
    (view.lens = !1));
  let [x, y] = s.P.hq[0];
  (view.jump(x + (view.portrait ? 22 : 12), y, view.portrait ? 165 : 120),
    ($('#title').hidden = !0),
    ($('#hud').hidden = !1),
    ($('#say').textContent = ''),
    closeSheet(),
    tab('works'),
    sizeMap(),
    say(`${s.P.name}. Bring down their Keystone.`, '', 6));
}
function say(text, kind = '', secs = 4) {
  let box = $('#say');
  if ([...box.children].some((p2) => p2.textContent === text && !p2.classList.contains('out'))) return;
  let p = document.createElement('p');
  for (p.textContent = text, p.className = kind, box.append(p); box.children.length > 4;) box.firstChild.remove();
  (setTimeout(() => p.classList.add('out'), secs * 1e3), setTimeout(() => p.remove(), secs * 1e3 + 500));
}
function hear(list2) {
  let s = G.s,
    mine2 = G.mode === 'play';
  for (let e of list2) {
    let near2 = e.x == null ? 1 : max13(0, 1.15 - hypot10(e.x - view.look.x, e.y - view.look.y) / (view.look.d * 0.75)),
      vis = e.x == null || sees(s, 0, e.x, e.y),
      k = near2 * (vis ? 1 : 0);
    if (
      G.mode !== 'title' &&
      (e.type === 'fire' && k > 0.1
        ? sfx({ rifle: 'rifle', burst: 'rotary', twin: 'gun', rail: 'rail', rocket: 'rocket', heavy: 'cannon' }[e.tool], k, e.tool)
        : e.type === 'claw' && k > 0.1
          ? sfx('claw', k, 'claw')
          : e.type === 'burst' && k > 0.1
            ? sfx('shell', k * min13(1.2, e.r / 4), 'shell')
            : e.type === 'death' && k > 0.05
              ? sfx('boom', k * min13(1.2, 0.4 + e.k * 0.6), 'boom')
              : e.type === 'fall' && (k > 0.05 || s.byId.get(e.id)?.team === 0)
                ? sfx('boom', max13(0.35, k * 1.5), 'fall')
                : e.type === 'impact' && snd.play('impact'),
      !!mine2)
    )
      if (e.type === 'placed' && e.team === 0) snd.play('place');
      else if (e.type === 'done' && e.team === 0) {
        let w = s.byId.get(e.id);
        (snd.play('done'), say(`${w.K.name} printed`, 'good', 3), deal());
      } else if (e.type === 'made' && e.team === 0)
        (snd.play('made'), G.saw[e.kind] || ((G.saw[e.kind] = 1), say(UNITS[e.kind].name + ' ready', 'good', 3)));
      else if (e.type === 'weighed' && e.team === 0 && near2 > 0.2) snd.play('coin');
      else if (e.type === 'alarm' && e.team === 0) {
        let w = s.byId.get(e.id);
        (snd.play('alarm'),
          say(`${w?.K.name || 'Something'} under fire`, 'bad', 4),
          G.alarms.push({ x: e.x, y: e.y, t: s.time }),
          (G.lastAlarm = [e.x, e.y]));
      } else if (e.type === 'fall') {
        let w = s.byId.get(e.id);
        (w?.team === 0 && !e.sold
          ? say(`${w.K.name} lost`, 'bad', 5)
          : w?.team === 1 && w.known && say(`Their ${w.K.name.toLowerCase()} is down`, 'good', 4),
          e.sold && snd.play('place'),
          deal());
      } else if (e.type === 'bark') {
        G.barks.length < 5 && (G.barks = G.barks.filter((b) => b.id !== e.id)).push({ id: e.id, text: e.text, t: s.time });
      } else if (e.type === 'found')
        s.byId.get(e.id).kind === 'keystone'
          ? say('Their Keystone, found', 'good', 5)
          : G.saw.found || ((G.saw.found = 1), say('Their works, sighted', '', 4));
      else if (e.type === 'stormSoon') say('Dust storm coming. Solar will fail.', '', 6);
      else if (e.type === 'storm') snd.play('storm');
      else if (e.type === 'calm') say('Storm over. It has stripped fresh ore.', 'good', 5);
      else if (e.type === 'charged') e.team === 0 && (say('Phobos has a slug for you', 'good', 6), snd.play('go'));
      else if (e.type === 'slug')
        (snd.play('slug'), e.team === 1 && (say('Slug inbound. Move!', 'bad', 4), G.alarms.push({ x: e.x, y: e.y, t: s.time })));
      else if (e.type === 'death') {
        let u = s.byId.get(e.id);
        u?.team === 0 && u.K.haul && say('Badger lost', 'bad', 4);
      } else
        e.type === 'over' &&
          ((G.endT = 0),
          (G.mode = 'end'),
          (G.plan = null),
          view.setGhost(null),
          (view.aimAt.x = e.x),
          (view.aimAt.y = e.y),
          (view.aimAt.d = view.portrait ? 140 : 120),
          ($('#place').hidden = !0),
          setTimeout(() => snd.play(e.win === 0 ? 'win' : 'lose'), 1600));
  }
}
var lastS = {};
function sfx(n, k, key) {
  let t = performance.now(),
    gap = { rifle: 70, twin: 60, burst: 75, shell: 70 }[key] || 50;
  !n || t - (lastS[key] || 0) < gap || ((lastS[key] = t), snd.play(n, min13(1.2, k)));
}
var list = () => (G.tab === 'works' ? [...BUILD, ...GUARD] : ['marine', ...FORGE]);
function deal() {
  if (G.mode === 'title') return;
  let el = $('#cards'),
    L = list();
  el.dataset.t !== G.tab &&
    ((el.dataset.t = G.tab),
    (el.scrollLeft = 0),
    (el.innerHTML = L.map((id) => {
      let K2 = WORKS[id] || UNITS[id];
      return `<button class="card" data-id="${id}"><img alt="" src="${art[id] || ''}"><i class="p" hidden></i><span class="n">${K2.name}<span class="c"></span></span><span class="q" hidden></span><span class="x" hidden><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7h10" stroke="#fff" stroke-width="3.4"/></svg></span></button>`;
    }).join('')));
  let s = G.s,
    S = s.side[0],
    hint = tour();
  for (let c of el.children) {
    let id = c.dataset.id,
      K2 = WORKS[id] || UNITS[id],
      open = unlocked(s, 0, K2) && (!K2.of || S.has[K2.of]),
      n = K2.of ? s.works.reduce((a, w) => a + (w.alive && w.team === 0 ? w.queue.filter((q2) => q2 === id).length : 0), 0) : 0;
    (c.classList.toggle('lock', !open), c.classList.toggle('poor', open && S.tonnes < K2.cost), c.classList.toggle('hint', hint === id));
    let need = !K2.of || S.has[K2.of] ? K2.need : K2.of,
      txt = open ? K2.cost + ' t' : 'Needs ' + WORKS[need].name.toLowerCase(),
      C2 = c.querySelector('.c');
    C2.textContent !== txt && (C2.textContent = txt);
    let q = c.querySelector('.q'),
      x = c.querySelector('.x'),
      p = c.querySelector('.p');
    ((q.hidden = x.hidden = !n), n && q.textContent !== String(n) && (q.textContent = n));
    let f2 = 0;
    if (K2.of) for (let w of s.works) w.alive && w.team === 0 && w.queue[0] === id && (f2 = max13(f2, w.prog));
    ((p.hidden = !n), n && (p.style.transform = `scaleY(${1 - f2})`));
  }
  let b = $('nav [data-tab=meks]'),
    dot2 = b.querySelector('em'),
    wantDot = G.tab === 'works' && S.has.foundry && !G.saw.meksTab;
  wantDot && !dot2 ? b.append(document.createElement('em')) : !wantDot && dot2 && dot2.remove();
}
function tab(t) {
  ((G.tab = t), t === 'meks' && G.saw && (G.saw.meksTab = 1));
  for (let b of document.querySelectorAll('nav [data-tab]')) b.classList.toggle('on', b.dataset.tab === t);
  deal();
}
function tour() {
  if (G.mode !== 'play' || (G.level > 0 && store.get('wins', 0) > 0)) return null;
  let s = G.s,
    S = s.side[0],
    n = (k) => S.count[k] || 0,
    next = n('smelter')
      ? S.make - S.draw < 20 && !n('reactor') && n('solar') < 5
        ? 'solar'
        : n('muster')
          ? n('foundry')
            ? null
            : 'foundry'
          : 'muster'
      : 'smelter',
    T = {
      smelter: 'Print a smelter by the blue ore',
      solar: 'You need power. Print a solar field',
      muster: 'Print a muster for marines',
      foundry: 'Print a foundry to build meks',
    };
  return (
    next &&
      G.said !== next + s.nid0 &&
      ((G.said = next + s.nid0), s.time > 1 ? say(T[next], '', 7) : setTimeout(() => say(T[next], '', 7), 2600)),
    !next && n('foundry') && S.has.foundry && !G.saw.go && ((G.saw.go = 1), say('Meks tab: build a force, then All army', '', 7)),
    next
  );
}
function press(id, isX) {
  let s = G.s,
    S = s.side[0],
    K2 = WORKS[id] || UNITS[id];
  if ((snd.unlock(), G.mode !== 'play')) return;
  if (isX) {
    cancel(s, 0, id) && (snd.play('ui'), deal());
    return;
  }
  if (!(unlocked(s, 0, K2) && (!K2.of || S.has[K2.of]))) {
    (snd.play('no'), say(`${K2.name}: ${K2.blurb}`, '', 5));
    return;
  }
  if (S.tonnes < K2.cost) {
    (snd.play('no'), say(`${K2.name} needs ${K2.cost} t`, 'bad', 2.5));
    return;
  }
  if (K2.of) {
    (train(s, 0, id) ? snd.play('ui') : (snd.play('no'), say('Queue full', 'bad', 2)), deal());
    return;
  }
  (snd.play('ui'), G.sel.clear(), startPlan(id));
}
function startPlan(id) {
  let s = G.s,
    K2 = WORKS[id],
    at = null,
    c = [view.aimAt.x, view.aimAt.y],
    rot = 0,
    bs = 1e9;
  if (id === 'smelter') {
    let h = s.works.find((w) => w.alive && w.team === 0 && w.kind === 'keystone'),
      b = null,
      d = 1e9;
    for (let [x, y, r2] of s.P.ore) {
      if (!s.ore.some((o) => o.t > 50 && hypot10(o.x - x, o.y - y) < r2)) continue;
      let q =
        hypot10(x - h.x, y - h.y) +
        (s.works.some((w) => w.alive && w.team === 0 && w.kind === 'smelter' && hypot10(w.x - x, w.y - y) < 30) ? 50 : 0);
      q < d && ((d = q), (b = [x, y]));
    }
    b && (c = b);
  }
  for (let r2 = 0; r2 < 64; r2 += 3)
    for (let k = 0; k < max13(1, r2); k++) {
      let a = (k / max13(1, r2)) * 2 * PI11,
        x = c[0] + cos12(a) * r2,
        y = c[1] + sin12(a) * r2;
      for (let q of [0, 90]) {
        if (r2 > bs) break;
        if (!canPlace(s, 0, id, x, y, q)) {
          ((bs = r2), (at = [x, y]), (rot = q), (r2 = 99), (k = 1e4));
          break;
        }
      }
    }
  (at || (at = c),
    (G.plan = { id, x: at[0], y: at[1], rot }),
    ($('#place').hidden = !1),
    (view.aimAt.x = at[0] - (view.portrait ? 10 : 4)),
    (view.aimAt.y = at[1]),
    (view.aimAt.d = min13(view.aimAt.d, view.portrait ? 150 : 120)),
    showPlan(),
    squad());
}
function showPlan() {
  let P2 = G.plan;
  if (!P2) return;
  let K2 = WORKS[P2.id],
    why = canPlace(G.s, 0, P2.id, P2.x, P2.y, P2.rot);
  ((P2.bad = why), view.setGhost(P2.id, P2.x, P2.y, P2.rot, !!why));
  let p = $('#place p'),
    h = `<b>${K2.name}, ${K2.cost} t</b>${esc(why || K2.blurb)}`;
  P2.h !== h && ((P2.h = h), (p.innerHTML = h), p.classList.toggle('bad', !!why), ($('#place .go').disabled = !!why));
}
function endPlan() {
  ((G.plan = null), ($('#place').hidden = !0), view.setGhost(null), deal());
}
function doPlan() {
  let P2 = G.plan;
  if (!P2 || P2.bad) return snd.play('no');
  if (place(G.s, 0, P2.id, P2.x, P2.y, P2.rot)) {
    let id = P2.id,
      more = G.keys?.has('Shift') && G.s.side[0].tonnes >= WORKS[id].cost;
    (endPlan(), more && startPlan(id));
  } else snd.play('no');
}
var turn2 = () => {
    G.plan && ((G.plan.rot = (G.plan.rot + 90) % 360), snd.play('ui'), showPlan());
  },
  mine = (u) => u && u.alive && u.team === 0,
  army = () => G.s.units.filter((u) => mine(u) && !u.K.haul);
function choose(ids, add) {
  add || G.sel.clear();
  for (let i of ids) G.sel.add(i);
  (ids.length && snd.play('sel', 0.8 + Math.random() * 0.5), squad());
}
var many = (n, v) => (v < 2 || n === 'Marines' ? n : n === 'Mantis' ? 'Mantises' : n + 's'),
  squadKey = '';
// What the picked meks are up to by themselves, when they agree
var DOING = {
    guard: 'Defending. On its own lead',
    aid: 'Gone to help a fight nearby',
    scout: 'Scouting',
    escort: 'Walking with a Badger',
    mend: 'Mending the wounded',
    heal: 'Off for repairs, then back',
    raid: 'Raiding a weak spot',
    picket: 'Holding an ore field',
    patrol: 'Walking its patrol',
  },
  doing = (us) => {
    let k = us[0]?.job?.k;
    return k && us.every((u) => u.job?.k === k) ? DOING[k] : '';
  };
function squad(force) {
  let el = $('#squad'),
    s = G.s;
  for (let i of [...G.sel]) mine(s.byId.get(i)) || G.sel.delete(i);
  let us = [...G.sel].map((i) => s.byId.get(i)),
    w = us.length === 1 && us[0].w ? us[0] : null,
    cnt = {};
  for (let u of us) u.u && (cnt[u.kind] = (cnt[u.kind] || 0) + 1);
  let key = G.plan
    ? 'plan'
    : w
      ? `w${w.id}${w.built >= 1}${w.fix}${w.hp < w.max}${w.rally ? 1 : 0}${G.sure === w.id}`
      : Object.entries(cnt).join() + us.length + us.every((u) => u.hold) + doing(us);
  if (key === squadKey && !force) return;
  if (((squadKey = key), G.plan || !us.length)) {
    el.innerHTML = '';
    return;
  }
  if (w) {
    el.innerHTML =
      `<div class="who"><b>${w.K.name}</b><span>${w.K.of || (w.queue && (w.kind === 'foundry' || w.kind === 'muster')) ? 'Tap the ground to set where they gather' : w.K.blurb}</span></div><button data-c="fix" class="${w.fix ? 'on' : ''}" ${w.built >= 1 && w.hp < w.max ? '' : 'disabled'}>Repair</button>` +
      (w.kind !== 'keystone'
        ? `<button data-c="sell" class="${G.sure === w.id ? 'sure' : ''}">${G.sure === w.id ? 'Sure? +' + worth(w) + ' t' : w.built < 1 ? 'Cancel' : 'Recycle'}</button>`
        : '');
    return;
  }
  let names = Object.entries(cnt).sort((a, b) => b[1] - a[1]),
    n = us.length,
    one2 = names.length === 1;
  el.innerHTML = `<div class="who"><b>${one2 ? UNITS[names[0][0]].name + (n > 1 ? ' &times; ' + n : '') : n + ' in hand'}</b><span>${
    one2
      ? doing(us) || UNITS[names[0][0]].blurb
      : names
          .slice(0, 4)
          .map(([k, v]) => v + ' ' + many(UNITS[k].name, v))
          .join(', ')
  }</span></div><button data-c="halt" class="${us.every((u) => u.hold) ? 'on' : ''}">Hold</button><button data-c="back">Fall back</button><button data-c="none" aria-label="Let go"><svg width="18" height="18" viewBox="0 0 18 18"><path d="M3 3l12 12M15 3L3 15" stroke="#24161c" stroke-width="3.4"/></svg></button>`;
}
function command(x, y, go) {
  let s = G.s,
    ids = [...G.sel],
    us = ids.map((i) => s.byId.get(i)).filter((u) => u?.u);
  if (!us.length) return;
  let e = under(x, y, 1);
  if (e) {
    (order(s, ids, 'hit', e.x, e.y, e.id),
      snd.play('attack', 0.8 + Math.random() * 0.4),
      G.pings.push({ x: e.x, y: e.y, t: G.clock, c: 16732726 }));
    return;
  }
  let m = under(x, y, 0);
  if (m?.w && m.kind === 'smelter' && us.some((u) => u.K.haul)) {
    (order(s, ids, 'hit', m.x, m.y, m.id), snd.play('move'));
    return;
  }
  (order(s, ids, go ? 'go' : 'push', x, y),
    snd.play('move', 0.85 + Math.random() * 0.4),
    G.pings.push({ x, y, t: G.clock, c: go ? 10479871 : 16774108 }));
}
function under(x, y, team, slack = G.touch ? 2.6 : 1) {
  let s = G.s,
    k = view.look.d / 130,
    b = null,
    d = 1e9;
  for (let u of s.units) {
    if (!u.alive || u.team !== team || (team && !sees(s, 0, u.x, u.y))) continue;
    let lift = (u.K.air || 0) * 0.62 + u.K.h * 0.3,
      q =
        hypot10(u.x + (view.portrait ? lift : 0) - x, u.y - (view.portrait ? 0 : -lift * 0) - y) -
        u.K.r -
        slack * k -
        (u.K.squad ? 0.7 : 0);
    q < 0 && q - (u.K.haul ? 0 : 0.5) < d && ((d = q), (b = u));
  }
  if (b) return b;
  for (let w of s.works)
    if (!(!w.alive || w.team !== team || (team && !w.known))) {
      for (let [a, c, r2] of w.c) if (hypot10(a - x, c - y) < r2 + 1) return w;
    }
  return null;
}
function tap(px, py, dbl) {
  let s = G.s,
    p = view.pick(px, py);
  if (!p || G.mode !== 'play') return;
  let [x, y] = p;
  if (G.aiming) {
    ((G.aiming = !1), strike(s, 0, x, y) && say('Slug away', '', 3));
    return;
  }
  if (G.plan) {
    ((G.plan.x = x), (G.plan.y = y), showPlan());
    return;
  }
  let us = [...G.sel].map((i) => s.byId.get(i)).filter((u) => u?.u),
    o = under(x, y, 0, us.length ? -0.25 : void 0);
  if (o?.u && (!us.length || dbl || !G.sel.has(o.id))) {
    choose(dbl ? s.units.filter((u) => mine(u) && u.kind === o.kind && onScreen(u)).map((u) => u.id) : o.K.squad ? mates(o) : [o.id]);
    return;
  }
  if (o?.w && us.length && !(o.kind === 'smelter' && us.some((u) => u.K.haul)) && !(o.hp < o.max && us.some((u) => u.K.mend))) {
    choose([o.id]);
    return;
  }
  if (us.length) {
    command(x, y, dbl);
    return;
  }
  let w = [...G.sel].map((i) => s.byId.get(i)).find((q) => q?.w);
  if (o?.w) {
    choose([o.id]);
    return;
  }
  if (w && (w.kind === 'foundry' || w.kind === 'muster')) {
    ((w.rally = [x, y]), snd.play('move'), G.pings.push({ x, y, t: G.clock, c: 16774108 }));
    return;
  }
  (G.sel.clear(), squad());
}
var mates = (u) => G.s.units.filter((o) => mine(o) && o.K.squad && hypot10(o.x - u.x, o.y - u.y) < 9).map((o) => o.id),
  onScreen = (u) => {
    let [a, b] = view.screen(u.x, u.y);
    return a > 0 && b > 0 && a < view.w && b < view.h;
  };
function boxPick(x0, y0, x1, y1, add) {
  let [a, b, c, d] = [min13(x0, x1), min13(y0, y1), max13(x0, x1), max13(y0, y1)],
    hit = G.s.units.filter((u) => {
      if (!mine(u)) return !1;
      let [x, y] = view.screen(u.x, u.y, (u.K.air || 0) + 1);
      return x >= a && x <= c && y >= b && y <= d;
    }),
    f2 = hit.filter((u) => !u.K.haul);
  choose(
    (f2.length ? f2 : hit).map((u) => u.id),
    add,
  );
}
var ov = $('#ov'),
  P = new Map(),
  drag = null,
  pinch = null,
  lastTap = { t: 0, x: 0, y: 0 },
  fling = null,
  grab = (x, y) => view.pick(x, y);
ov.addEventListener('contextmenu', (e) => e.preventDefault());
ov.addEventListener('pointerdown', (e) => {
  snd.unlock();
  try {
    ov.setPointerCapture(e.pointerId);
  } catch {}
  if (
    ((G.touch = e.pointerType !== 'mouse'),
    P.set(e.pointerId, { x: e.clientX, y: e.clientY }),
    (fling = null),
    G.mode !== 'play' && G.mode !== 'end')
  )
    return;
  if (P.size === 2) {
    let [a, b] = [...P.values()];
    ((drag = null), (pinch = { d: hypot10(a.x - b.x, a.y - b.y), z: view.aimAt.d, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }));
    return;
  }
  let g = grab(e.clientX, e.clientY),
    onGhost = G.plan && g && hypot10(g[0] - G.plan.x, g[1] - G.plan.y) < WORKS[G.plan.id].r + 4;
  drag = {
    id: e.pointerId,
    x0: e.clientX,
    y0: e.clientY,
    x: e.clientX,
    y: e.clientY,
    t: performance.now(),
    b: e.button,
    mode: onGhost && (G.touch || e.button === 0) ? 'ghost' : null,
    off: onGhost ? [G.plan.x - g[0], G.plan.y - g[1]] : null,
    add: e.shiftKey,
  };
});
ov.addEventListener('pointermove', (e) => {
  let q = P.get(e.pointerId);
  if (((G.mouse = [e.clientX, e.clientY]), !q)) {
    if (G.plan && !G.touch) {
      let g = grab(e.clientX, e.clientY);
      g && !G.plan.pin && ((G.plan.x = g[0]), (G.plan.y = g[1]), showPlan());
    }
    return;
  }
  let dx = e.clientX - q.x,
    dy = e.clientY - q.y;
  if (((q.x = e.clientX), (q.y = e.clientY), pinch && P.size >= 2)) {
    let [a, b] = [...P.values()],
      d = hypot10(a.x - b.x, a.y - b.y),
      mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2;
    ((view.aimAt.d = (pinch.z * pinch.d) / max13(20, d)),
      slide(mx - pinch.x, my - pinch.y),
      (pinch.x = mx),
      (pinch.y = my),
      view.clamp(),
      (view.look.d = view.aimAt.d));
    return;
  }
  if (!(!drag || drag.id !== e.pointerId)) {
    if (
      (!drag.mode &&
        hypot10(e.clientX - drag.x0, e.clientY - drag.y0) > (G.touch ? 9 : 5) &&
        (drag.mode = drag.b === 1 || drag.b === 2 ? 'pan' : G.touch ? (G.box ? 'box' : 'pan') : 'box'),
      (drag.x = e.clientX),
      (drag.y = e.clientY),
      drag.mode === 'pan')
    ) {
      slide(dx, dy);
      let t = performance.now();
      fling = { vx: dx, vy: dy, t };
    } else if (drag.mode === 'ghost') {
      let g = grab(e.clientX, e.clientY);
      g && ((G.plan.x = g[0] + drag.off[0]), (G.plan.y = g[1] + drag.off[1]), showPlan());
    }
  }
});
function slide(dx, dy) {
  let m = (2 * view.look.d * Math.tan(((view.portrait ? 44 : 34) * PI11) / 360)) / view.h,
    v = m / sin12(view.portrait ? 0.96 : 0.92);
  (view.portrait ? ((view.aimAt.x += dy * v), (view.aimAt.y += dx * m)) : ((view.aimAt.y += dy * v), (view.aimAt.x -= dx * m)),
    view.clamp(),
    (view.look.x = view.aimAt.x),
    (view.look.y = view.aimAt.y));
}
var up = (e) => {
  let had = P.delete(e.pointerId);
  if (pinch) {
    (P.size < 2 && (pinch = null), (drag = null));
    return;
  }
  if (!drag || drag.id !== e.pointerId || !had) return;
  let d = drag;
  if (((drag = null), e.type === 'pointercancel')) return;
  if (d.mode === 'box') {
    (G.mode === 'play' && boxPick(d.x0, d.y0, d.x, d.y, d.add), G.box && setBox(!1));
    return;
  }
  if (d.mode === 'pan') {
    (!fling || performance.now() - fling.t > 60) && (fling = null);
    return;
  }
  if (d.mode === 'ghost' && hypot10(d.x - d.x0, d.y - d.y0) > 6) return;
  fling = null;
  let t = performance.now(),
    dbl = t - lastTap.t < 330 && hypot10(lastTap.x - d.x0, lastTap.y - d.y0) < 26;
  if (((lastTap = { t: dbl ? 0 : t, x: d.x0, y: d.y0 }), !G.touch)) {
    let g = grab(d.x0, d.y0);
    if (!g || G.mode !== 'play') return;
    if (d.b === 2) {
      if (G.plan) return endPlan();
      if (G.aiming) {
        G.aiming = !1;
        return;
      }
      let w = [...G.sel].map((i) => G.s.byId.get(i)).find((q) => q?.w);
      return w && (w.kind === 'foundry' || w.kind === 'muster')
        ? ((w.rally = g), G.pings.push({ x: g[0], y: g[1], t: G.clock, c: 16774108 }), snd.play('move'))
        : command(g[0], g[1], d.add || dbl);
    }
    if (d.b === 0) {
      if (G.aiming || G.plan) return G.plan ? ((G.plan.x = g[0]), (G.plan.y = g[1]), showPlan(), doPlan()) : tap(d.x0, d.y0);
      let o = under(g[0], g[1], 0);
      o
        ? dbl && o.u
          ? choose(G.s.units.filter((u) => mine(u) && u.kind === o.kind && onScreen(u)).map((u) => u.id))
          : choose(o.u && o.K.squad ? mates(o) : [o.id], d.add)
        : under(g[0], g[1], 1) && G.sel.size
          ? command(g[0], g[1])
          : d.add || (G.sel.clear(), squad());
    }
    return;
  }
  tap(d.x0, d.y0, dbl);
};
ov.addEventListener('pointerup', up);
ov.addEventListener('pointercancel', up);
ov.addEventListener(
  'wheel',
  (e) => {
    if ((e.preventDefault(), G.mode === 'play' && (e.ctrlKey || abs10(e.deltaY) >= abs10(e.deltaX)))) {
      let g = grab(e.clientX, e.clientY),
        k = Math.exp(max13(-60, min13(60, e.deltaY)) * 0.0022 * (e.ctrlKey ? 3 : 1)),
        d0 = view.aimAt.d;
      ((view.aimAt.d *= k), view.clamp());
      let r2 = 1 - view.aimAt.d / d0;
      (g && ((view.aimAt.x += (g[0] - view.aimAt.x) * r2), (view.aimAt.y += (g[1] - view.aimAt.y) * r2)), view.clamp());
    }
  },
  { passive: !1 },
);
function setBox(v) {
  ((G.box = v), $('#box').classList.toggle('live', v));
}
G.keys = new Set();
addEventListener('keydown', (e) => {
  if (e.metaKey || (G.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key), G.mode !== 'play')) return;
  let k = e.key.toLowerCase();
  if (/^[1-9]$/.test(k)) {
    if (e.ctrlKey || e.altKey) ((G.groups[k] = [...G.sel]), e.preventDefault(), say('Group ' + k + ' set', '', 1.6));
    else {
      let L = (G.groups[k] || []).filter((i) => mine(G.s.byId.get(i)));
      if (L.length) {
        if (G.lastGroup === k && performance.now() - G.groupT < 400) {
          let u = G.s.byId.get(L[0]);
          ((view.aimAt.x = u.x), (view.aimAt.y = u.y));
        }
        (choose(L), (G.lastGroup = k), (G.groupT = performance.now()));
      }
    }
    return;
  }
  if (k === 'escape') G.plan ? endPlan() : G.aiming ? (G.aiming = !1) : G.sel.size ? (G.sel.clear(), squad()) : pause();
  else if (k === 'h') act('halt');
  else if (k === 'b') act('back');
  else if (k === 'e') $('#all').click();
  else if (k === 'q') tab(G.tab === 'works' ? 'meks' : 'works');
  else if (k === 'r') turn2();
  else if (k === 'enter' && G.plan) doPlan();
  else if (k === 'p') pause();
  else if (k === ' ') {
    e.preventDefault();
    let a = G.lastAlarm || G.s.P.hq[0];
    ((view.aimAt.x = a[0]), (view.aimAt.y = a[1]), (G.lastAlarm = null));
  }
});
addEventListener('keyup', (e) => G.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
addEventListener('blur', () => {
  (G.keys.clear(), P.clear(), (drag = pinch = null));
});
function steer(dt) {
  let K2 = G.keys,
    x = 0,
    y = 0;
  if (
    ((K2.has('w') || K2.has('ArrowUp')) && (y = 1),
    (K2.has('s') || K2.has('ArrowDown')) && (y = -1),
    (K2.has('a') || K2.has('ArrowLeft')) && (x = -1),
    (K2.has('d') || K2.has('ArrowRight')) && (x = 1),
    !G.touch && G.mouse && document.fullscreenElement)
  ) {
    let [a, b] = G.mouse;
    (a < 4 && (x = -1), a > view.w - 5 && (x = 1), b < 4 && (y = 1), b > view.h - 5 && (y = -1));
  }
  if (x || y) {
    let v = view.look.d * 0.85 * dt;
    (view.portrait ? ((view.aimAt.x += y * v), (view.aimAt.y -= x * v)) : ((view.aimAt.x += x * v), (view.aimAt.y += y * v)), view.clamp());
  }
  fling &&
    !drag &&
    (slide(fling.vx, fling.vy),
    (fling.vx *= Math.exp(-dt * 5)),
    (fling.vy *= Math.exp(-dt * 5)),
    hypot10(fling.vx, fling.vy) < 0.3 && (fling = null));
}
function act(c) {
  let s = G.s,
    ids = [...G.sel],
    w = s.byId.get(ids[0]);
  if (c === 'halt') {
    // Hold pins them to the spot. Press it again and they are free to act for themselves.
    let us = ids.map((i) => s.byId.get(i)).filter((u) => u?.u);
    (us.length && us.every((u) => u.hold)
      ? (us.forEach((u) => ((u.hold = !1), (u.postT = s.time - 9))), say('Free to act', 'good', 2))
      : (halt(s, ids), say('Holding. They stay put', '', 2)),
      snd.play('ui'));
  }
  else if (c === 'back') {
    let [x, y] = s.P.hq[0];
    (order(s, ids, 'go', x + 20, y), snd.play('move'), say('Falling back', '', 2));
  } else
    c === 'none'
      ? G.sel.clear()
      : c === 'fix' && w?.w
        ? ((w.fix = !w.fix), snd.play('ui'))
        : c === 'sell' &&
          w?.w &&
          (G.sure === w.id
            ? ((G.sure = 0), recycle(s, w), G.sel.clear())
            : ((G.sure = w.id),
              snd.play('ui'),
              setTimeout(() => {
                G.sure === w.id && ((G.sure = 0), squad(!0));
              }, 3e3)));
  squad(!0);
}
$('#squad').addEventListener('click', (e) => {
  let b = e.target.closest('[data-c]');
  b && act(b.dataset.c);
});
$('nav').addEventListener('click', (e) => {
  let b = e.target.closest('button');
  if (b) {
    if ((snd.unlock(), b.dataset.tab)) (tab(b.dataset.tab), snd.play('ui'));
    else if (b.id === 'all') {
      let a = army();
      if (a.length) {
        let all = a.every((u) => G.sel.has(u.id));
        if ((choose(a.map((u) => u.id)), all)) {
          let u = a[0];
          ((view.aimAt.x = a.reduce((q, u2) => q + u2.x, 0) / a.length), (view.aimAt.y = a.reduce((q, u2) => q + u2.y, 0) / a.length));
        }
      } else say('No army yet', '', 2);
    } else if (b.id === 'box') (setBox(!G.box), snd.play('ui'), G.box && say('Drag a box round your meks', '', 2.5));
    else if (b.id === 'home') {
      let [x, y] = G.s.P.hq[0];
      ((view.aimAt.x = x + 8), (view.aimAt.y = y), snd.play('ui'));
    }
  }
});
$('#cards').addEventListener('click', (e) => {
  let c = e.target.closest('.card');
  c && press(c.dataset.id, !!e.target.closest('.x'));
});
$('#cards').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  let c = e.target.closest('.card');
  c && press(c.dataset.id, !0);
});
$('#cards').addEventListener(
  'wheel',
  (e) => {
    $('#cards').scrollLeft += e.deltaY + e.deltaX;
  },
  { passive: !0 },
);
$('#place').addEventListener('click', (e) => {
  let p = e.target.dataset?.p;
  p === 'no' ? (snd.play('ui'), endPlan()) : p === 'turn' ? turn2() : p === 'yes' && doPlan();
});
function chips() {
  let el = $('#chips'),
    s = G.s;
  for (let k of [1, 2, 3]) {
    let b = el.children[k - 1],
      L = (G.groups[k] || []).filter((i) => mine(s.byId.get(i))),
      on = L.length && L.length === G.sel.size && L.every((i) => G.sel.has(i)),
      t = k + ':' + L.length + on;
    b.dataset.k !== t &&
      ((b.dataset.k = t),
      (b.innerHTML = `<b>${k}</b><i>${L.length || 'set'}</i>`),
      b.classList.toggle('on', !!on),
      b.classList.toggle('none', !L.length));
  }
  el.hidden = !!G.plan || !army().length || (!G.sel.size && ![1, 2, 3].some((k) => G.groups[k]?.length));
}
{
  let held = 0,
    k = 0,
    el = $('#chips'),
    put = () => {
      let L = [...G.sel].filter((i) => G.s.byId.get(i)?.u);
      if (!L.length) return say('Pick some meks first', '', 2);
      ((G.groups[k] = L), snd.play('done'), say(`Group ${k}: ${L.length}`, 'good', 2), chips());
    };
  (el.addEventListener('pointerdown', (e) => {
    let b = e.target.closest('button');
    b &&
      ((k = [...el.children].indexOf(b) + 1),
      clearTimeout(held),
      (held = setTimeout(() => {
        ((held = 0), put());
      }, 480)));
  }),
    el.addEventListener('pointerup', () => {
      if (!held) return;
      (clearTimeout(held), (held = 0));
      let L = (G.groups[k] || []).filter((i) => mine(G.s.byId.get(i)));
      if (!L.length) return put();
      let again = L.every((i) => G.sel.has(i)) && L.length === G.sel.size;
      if ((choose(L), again)) {
        let u = G.s.byId.get(L[0]);
        ((view.aimAt.x = u.x), (view.aimAt.y = u.y));
      }
    }),
    el.addEventListener('contextmenu', (e) => e.preventDefault()));
}
$('#slug').addEventListener('click', () => {
  let S = G.s.side[0];
  S.charge >= 1
    ? ((G.aiming = !G.aiming), snd.play('ui'), G.aiming && say('Tap where it should land', '', 5))
    : say(S.power < 1 ? 'The link needs full power' : `Slug ready in ${ceil3((1 - S.charge) * WORKS.link.charge)} s`, '', 3);
});
$('#menu').addEventListener('click', () => pause());
var HOW =
  '<h2>How to play</h2><ul><li><b>Dig.</b> Print a smelter near the slate-blue ore. Its Badger hauls by itself, and strips wrecks too: a dead mek is worth a third of its price.</li><li><b>Power.</b> Solar is cheap and fails in dust storms. A reactor does not.</li><li><b>Fight.</b> Tap a mek, or All army, then tap the ground. They fight anything they meet. Tap twice to march without stopping.</li><li><b>They think.</b> Leave them alone and they act for themselves: scout, guard Badgers, help a losing fight, take cover, go for repairs, then return to where you left them. Your orders always come first. Hold pins them; press it again to free them. They won\u2019t storm the Keystone without you.</li><li><b>Match-ups.</b> Jackals and marines beat drones. Rooks hold the line. Mantises rush guns. Kestrels crack heavy plate. Harps outrange turrets.</li><li><b>Win.</b> Bring down their Keystone before they bring down yours.</li></ul><p>Mouse: drag a box to pick, right click to send, wheel to zoom, WASD to move, Ctrl and a number to set a group.</p>';
function sheet(html) {
  (($('#sheet>div').innerHTML = html), ($('#sheet').hidden = !1));
}
function closeSheet() {
  $('#sheet').hidden = !0;
}
function pause() {
  G.mode === 'play' && ((G.mode = 'pause'), snd.play('ui'), options());
}
var options = () =>
  sheet(
    `<h2>Paused</h2><button class="go" data-s="resume">Back to it</button><button data-s="how">How to play</button><button data-s="sound">Sound: ${snd.muted ? 'off' : 'on'}</button><button data-s="music">Music: ${music.on ? 'on' : 'off'}</button><button data-s="wits">Meks act for themselves: ${G.wits ? 'on' : 'off'}</button><button data-s="lens">Lens blur: ${view.lens ? 'on' : 'off'}</button><button data-s="again">Start this field again</button><button data-s="quit">Give up the claim</button>`,
  );
// Turn your own side's judgement on or off
function wake() {
  let s = G.s;
  s.side[0].wits = G.wits ? 2 : 0;
  if (!G.wits) for (let u of s.units) u.team === 0 && !u.K.haul && drop0(s, u);
}
function finish() {
  let s = G.s,
    won = s.over.win === 0,
    A = s.side[0],
    B = s.side[1],
    m = s.over.t;
  won && store.set('wins', store.get('wins', 0) + 1);
  let row = (n, a, b) => `<tr><td>${n}</td><td>${a}</td><td>${b}</td></tr>`,
    t = (v) => round5(v).toLocaleString('en-GB');
  sheet(
    `<h2>${won ? 'The claim is yours' : 'Claim lost'}</h2><p>${won ? `Their Keystone fell after ${floor9(m / 60)} min ${String(floor9(m % 60)).padStart(2, '0')} s. ${s.P.name} is weighed under your name now.` : `Your Keystone held for ${floor9(m / 60)} min ${String(floor9(m % 60)).padStart(2, '0')} s. They are already stripping it.`}</p><table><tr><th></th><th>You</th><th>Them</th></tr>${row('Ore weighed in, t', t(A.mined - A.salvaged > 0 ? A.mined - A.salvaged : 0), t(max13(0, B.mined - B.salvaged)))}${row('Salvage, t', t(A.salvaged), t(B.salvaged))}${row('Sent out', A.made, B.made)}${row('Lost', A.lost, B.lost)}</table><button class="go" data-s="again">Fight it again</button><button data-s="quit">Another field</button>`,
  );
}
$('#sheet').addEventListener('click', (e) => {
  if (e.target.id === 'sheet' && G.mode === 'pause') return ((G.mode = 'play'), closeSheet());
  let a = e.target.dataset?.s;
  a &&
    (snd.play('ui'),
    a === 'resume'
      ? ((G.mode = 'play'), closeSheet())
      : a === 'how'
        ? sheet(HOW + `<button class="go" data-s="${G.mode === 'title' ? 'shut' : 'opts'}">Right</button>`)
        : a === 'shut'
          ? closeSheet()
          : a === 'opts'
            ? options()
            : a === 'sound'
              ? (snd.toggle(), options())
              : a === 'music'
                ? (music.toggle(), options())
                : a === 'wits'
                  ? ((G.wits = !G.wits), store.set('wits', G.wits), wake(), options())
                : a === 'lens'
                  ? ((view.lens = !view.lens), options())
                  : a === 'again'
                    ? start()
                    : a === 'quit' && (closeSheet(), demo()));
});
function fields() {
  let drawMap2 = (c, M) => {
      let w = (c.width = 220),
        h = (c.height = 124),
        g = c.getContext('2d'),
        k = w / F.W;
      ((g.fillStyle = '#b9713f'), g.fillRect(0, 0, w, h));
      let X = (x, y) => [(x + F.W / 2) * k, h / 2 - y * k];
      ((g.strokeStyle = 'rgba(255,226,186,.45)'), (g.lineWidth = 3));
      for (let R of M.roads) (g.beginPath(), R.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...X(...p))), g.stroke());
      for (let [x, y, r2] of M.rocks) ((g.fillStyle = '#5f3220'), g.beginPath(), g.arc(...X(x, y), r2 * k + 1, 0, 7), g.fill());
      for (let [x, y, r2] of M.ore) ((g.fillStyle = '#3b4470'), g.beginPath(), g.arc(...X(x, y), r2 * k, 0, 7), g.fill());
      M.hq.forEach(([x, y], i) => {
        g.fillStyle = i ? RED3 : '#35d0ba';
        let [a, b] = X(x, y);
        g.fillRect(a - 6, b - 6, 12, 12);
      });
    },
    put = (el, items, cur, cb, extra) => {
      (el.querySelectorAll('button,p').forEach((n) => n.remove()),
        items.forEach((m, i) => {
          let b = document.createElement('button');
          if (((b.type = 'button'), extra)) {
            let c = document.createElement('canvas');
            (extra(c, m), b.append(c));
          }
          (b.append(m.name),
            (b.className = i === cur ? 'on' : ''),
            (b.onclick = () => {
              (snd.unlock(), snd.play('ui'), cb(i));
            }),
            el.append(b));
        }));
      let p = document.createElement('p');
      ((p.textContent = items[cur].note), el.append(p));
    };
  (put(
    $('#maps'),
    MAPS,
    G.map,
    (i) => {
      ((G.map = i), fields(), demo());
    },
    drawMap2,
  ),
    put($('#foes'), HARD, G.level, (i) => {
      ((G.level = i), fields());
    }));
}
$('#start').onclick = () => {
  (snd.unlock(), snd.play('go'), start());
};
$('#how').onclick = () => {
  (snd.unlock(), snd.play('ui'), sheet(HOW + '<button class="go" data-s="shut">Right</button>'));
};
var mp = $('#map'),
  mg = mp.getContext('2d'),
  mw = 0,
  mh = 0,
  upr = !0,
  base2 = null,
  fogC = document.createElement('canvas');
function sizeMap() {
  upr = view.portrait;
  let k = upr ? min13(0.4, (view.h * 0.2) / F.W) : min13(0.66, (view.h < 520 ? 160 : 218) / F.W);
  ((mw = round5((upr ? F.H : F.W) * k)), (mh = round5((upr ? F.W : F.H) * k)));
  let r2 = min13(2, devicePixelRatio || 1);
  ((mp.width = mw * r2),
    (mp.height = mh * r2),
    (mp.style.width = mw + 6 + 'px'),
    (mp.style.height = mh + 6 + 'px'),
    mg.setTransform(r2, 0, 0, r2, 0, 0),
    (base2 = document.createElement('canvas')),
    (base2.width = mw * r2),
    (base2.height = mh * r2));
  // on a laptop-sized window the dock would cover the map, so lift the map above it
  mp.style.bottom = '';
  let dock1 = $('footer').getBoundingClientRect(),
    box1 = mp.getBoundingClientRect();
  !upr && box1.left < dock1.right && box1.bottom > dock1.top && (mp.style.bottom = view.h - dock1.top + 8 + 'px');
  let g = base2.getContext('2d');
  (g.scale(r2, r2), (g.fillStyle = '#c98452'), g.fillRect(0, 0, mw, mh));
  let q = mw / (upr ? F.H : F.W);
  ((g.strokeStyle = 'rgba(255,226,186,.4)'), (g.lineWidth = 1.5));
  for (let R of G.s.P.roads) (g.beginPath(), R.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...M2(...p))), g.stroke());
  for (let [x, y, r3, kd] of G.s.rocks)
    ((g.fillStyle = kd ? '#8a5638' : '#5f3220'), g.beginPath(), g.arc(...M2(x, y), r3 * q + 0.5, 0, 7), g.fill());
  ((fogC.width = FX), (fogC.height = FY));
}
var M2 = (x, y) =>
  upr ? [((F.H / 2 - y) / F.H) * mw, ((F.W / 2 - x) / F.W) * mh] : [((x + F.W / 2) / F.W) * mw, ((F.H / 2 - y) / F.H) * mh];
function drawMap() {
  let s = G.s,
    S = s.side[0],
    q = mw / (upr ? F.H : F.W),
    live = !!S.has.array && S.power >= 0.99;
  ((mg.globalAlpha = 1), mg.drawImage(base2, 0, 0, mw, mh), (mg.fillStyle = '#39426c'));
  for (let o of s.ore)
    if (o.t > 8 && (s.seen[0] || !0)) {
      let [a, b] = M2(o.x, o.y);
      mg.fillRect(a - 1, b - 1, 2, 2);
    }
  let f2 = fogC.getContext('2d'),
    d = f2.createImageData(FX, FY);
  for (let i = 0; i < FX * FY; i++)
    ((d.data[i * 4] = 62), (d.data[i * 4 + 1] = 34), (d.data[i * 4 + 2] = 34), (d.data[i * 4 + 3] = s.vis[i] ? 0 : s.seen[i] ? 70 : 218));
  (f2.putImageData(d, 0, 0),
    mg.save(),
    (mg.imageSmoothingEnabled = !0),
    upr
      ? (mg.translate(mw, mh), mg.rotate(-PI11 / 2), mg.scale(mh / FX, mw / FY), mg.scale(1, -1), mg.drawImage(fogC, 0, 0))
      : (mg.translate(0, mh), mg.scale(mw / FX, -mh / FY), mg.drawImage(fogC, 0, 0)),
    mg.restore());
  for (let w of s.works) {
    if (!w.alive || (w.team && !w.known)) continue;
    let [a, b] = M2(w.x, w.y),
      z = max13(2.4, w.r * q * 0.62);
    ((mg.fillStyle = w.team ? RED3 : '#35d0ba'), mg.fillRect(a - z, b - z, z * 2, z * 2));
  }
  for (let u of s.units) {
    if (!u.alive || (u.team && !sees(s, 0, u.x, u.y) && !(live && hypot10(u.x - s.P.hq[0][0], u.y - s.P.hq[0][1]) < 225))) continue;
    let [a, b] = M2(u.x, u.y),
      z = u.K.squad ? 1 : 1.7;
    ((mg.fillStyle = u.team ? '#ff7a5c' : G.sel.has(u.id) ? '#fff' : '#8af5e4'), mg.fillRect(a - z, b - z, z * 2, z * 2));
  }
  for (let a of G.alarms) {
    let e = s.time - a.t;
    if (e < 6) {
      let [x, y] = M2(a.x, a.y);
      ((mg.strokeStyle = '#ffd24a'), (mg.lineWidth = 2), mg.beginPath(), mg.arc(x, y, 4 + ((e * 1.5) % 1) * 10, 0, 7), mg.stroke());
    }
  }
  let c = view.corners();
  c.every(Boolean) &&
    ((mg.strokeStyle = '#fff3dc'),
    (mg.lineWidth = 1.5),
    mg.beginPath(),
    c.forEach((p, i) => mg[i ? 'lineTo' : 'moveTo'](...M2(...p))),
    mg.closePath(),
    mg.stroke());
}
var goMap = (e) => {
  let r2 = mp.getBoundingClientRect(),
    a = (e.clientX - r2.left - 3) / mw,
    b = (e.clientY - r2.top - 3) / mh,
    x = upr ? F.W / 2 - b * F.W : a * F.W - F.W / 2,
    y = upr ? F.H / 2 - a * F.H : F.H / 2 - b * F.H;
  if (e.button === 2 && G.sel.size) return command(x, y);
  ((view.aimAt.x = x), (view.aimAt.y = y), view.clamp());
};
mp.addEventListener('contextmenu', (e) => e.preventDefault());
mp.addEventListener('pointerdown', (e) => {
  try {
    mp.setPointerCapture(e.pointerId);
  } catch {}
  ((mp.down = e.button !== 2), goMap(e));
});
mp.addEventListener('pointermove', (e) => {
  mp.down && goMap(e);
});
mp.addEventListener('pointerup', () => (mp.down = !1));
var og = ov.getContext('2d'),
  dpr = 1;
function overlay() {
  let s = G.s;
  if ((og.setTransform(dpr, 0, 0, dpr, 0, 0), og.clearRect(0, 0, view.w, view.h), G.mode === 'title' || !s)) return;
  let bar = (x, y, w, k, c) => {
      ((og.fillStyle = INK2),
        og.fillRect(x - w / 2 - 1.5, y - 1.5, w + 3, 6),
        (og.fillStyle = c),
        og.fillRect(x - w / 2, y, w * max13(0, k), 3));
    },
    z = 130 / view.look.d;
  for (let u of s.units) {
    if (!u.alive || !(G.sel.has(u.id) || (u.hp < u.max * 0.995 && u.flash < 4)) || (u.team && !sees(s, 0, u.x, u.y))) continue;
    let [x, y, ok] = view.screen(u.x, u.y, (u.K.air || 0) + u.K.h + 1.2);
    !ok ||
      x < -20 ||
      x > view.w + 20 ||
      y < 0 ||
      y > view.h ||
      bar(x, y, max13(14, u.K.r * 13 * z), u.hp / u.max, u.team ? RED3 : u.hp < u.max * 0.35 ? AMBER2 : TEAL2);
  }
  for (let w of s.works) {
    if (
      !w.alive ||
      (w.team && !sees(s, 0, w.x, w.y)) ||
      !(G.sel.has(w.id) || w.built < 1 || w.flash < 5 || w.fix || (w.queue.length && w.team === 0))
    )
      continue;
    let [x, y, ok] = view.screen(w.x, w.y, w.K.fleet != null ? 9 : w.kind === 'link' ? 26 : 15);
    if (!ok) continue;
    let W = max13(34, w.r * 7 * z);
    (w.built < 1
      ? bar(x, y, W, w.built, AMBER2)
      : (G.sel.has(w.id) || w.flash < 5 || w.fix) && bar(x, y, W, w.hp / w.max, w.team ? RED3 : w.hp < w.max * 0.35 ? AMBER2 : TEAL2),
      w.queue.length && w.team === 0 && w.built >= 1 && bar(x, y + 8, W, w.prog, CREAM3));
  }
  // call-outs: what a unit has just decided to do
  G.barks = G.barks.filter((b) => s.time - b.t < 2.6 && s.byId.get(b.id)?.alive);
  ((og.font = `700 17px 'Sofia Sans Extra Condensed','Arial Narrow',sans-serif`), (og.textBaseline = 'middle'));
  let used = [];
  for (let b of G.barks) {
    let u = s.byId.get(b.id),
      [x, y, ok] = view.screen(u.x, u.y, (u.K.air || 0) + u.K.h + 2.4);
    if (!ok || x < 0 || y < 64 || x > view.w || y > view.h - 170) continue;
    let w = og.measureText(b.text).width + 14,
      e = s.time - b.t,
      X = max13(w / 2 + 4, min13(view.w - w / 2 - 4, x)),
      Y = y - 16;
    for (let q of used) abs10(q[0] - X) < (q[2] + w) / 2 + 4 && abs10(q[1] - Y) < 25 && (Y = q[1] - 26);
    (used.push([X, Y, w]),
      (og.globalAlpha = min13(1, e * 7, (2.6 - e) * 3)),
      (og.fillStyle = INK2),
      og.fillRect(X - w / 2, Y - 11, w, 22),
      og.beginPath(),
      og.moveTo(x - 5, Y + 11),
      og.lineTo(x + 5, Y + 11),
      og.lineTo(x, Y + 17),
      og.fill(),
      (og.fillStyle = CREAM3),
      og.fillText(b.text, X - w / 2 + 7, Y + 1),
      (og.globalAlpha = 1));
  }
  if (
    (G.box && !drag && ((og.strokeStyle = AMBER2), (og.lineWidth = 4), og.strokeRect(5, 54, view.w - 10, view.h - 60)),
    drag?.mode === 'box')
  ) {
    ((og.fillStyle = 'rgba(243,223,196,.16)'), (og.strokeStyle = CREAM3), (og.lineWidth = 2));
    let r2 = [drag.x0, drag.y0, drag.x - drag.x0, drag.y - drag.y0];
    (og.fillRect(...r2), og.strokeRect(...r2));
  }
  G.aiming && ((og.strokeStyle = '#ff4a2a'), (og.lineWidth = 4), og.strokeRect(5, 54, view.w - 10, view.h - 60));
  for (let a of G.alarms) {
    if (s.time - a.t > 7) continue;
    let [x, y] = view.screen(a.x, a.y),
      cx2 = view.w / 2,
      cy2 = view.h * 0.42;
    if (x > 20 && x < view.w - 20 && y > 70 && y < view.h - 190) continue;
    let an = Math.atan2(y - cy2, x - cx2),
      k = min13(abs10((view.w / 2 - 34) / cos12(an)), abs10((view.h * 0.3) / sin12(an)));
    (og.save(),
      og.translate(cx2 + cos12(an) * k, cy2 + sin12(an) * k),
      og.rotate(an),
      (og.fillStyle = floor9(s.time * 4) % 2 ? RED3 : '#ffb39c'),
      og.beginPath(),
      og.moveTo(17, 0),
      og.lineTo(-9, -13),
      og.lineTo(-4, 0),
      og.lineTo(-9, 13),
      og.fill(),
      og.restore());
  }
  s.time % 60 > 58 && (G.alarms = G.alarms.filter((a) => s.time - a.t < 8));
}
var shown = 0;
function hud() {
  let s = G.s,
    S = s.side[0];
  ((shown += (S.tonnes - shown) * 0.3), abs10(S.tonnes - shown) < 1 && (shown = S.tonnes));
  let T = $('#tonnes b'),
    v = floor9(shown + 0.01).toLocaleString('en-GB');
  T.textContent !== v && (T.textContent = v);
  let p = $('#power');
  (p.classList.toggle('low', S.power < 1),
    (p.querySelector('s').style.transform =
      `scaleX(${min13(1, (S.make / max13(1, S.draw, S.make)) * (S.draw ? min13(1, S.make / S.draw) : 1) * (S.power < 1 ? 1 : 1 - (S.draw / max13(1, S.make)) * 0))})`),
    (p.querySelector('b').textContent = `${round5(S.draw)}/${round5(S.make)}`),
    (p.querySelector('s').style.transform = `scaleX(${S.make ? min13(1, S.draw / S.make) : 0})`));
  let W = s.storm,
    k = $('#sky');
  (k.classList.toggle('warn', W.on || W.warned),
    (k.firstChild.textContent = W.on
      ? `Storm ${ceil3(42 - W.t)} s`
      : W.warned
        ? `Storm in ${max13(0, ceil3(W.next))} s`
        : `${floor9(s.time / 60)}:${String(floor9(s.time % 60)).padStart(2, '0')}`));
  let b = $('#slug');
  if (((b.hidden = !S.has.link), S.has.link)) {
    b.classList.toggle('ready', S.charge >= 1);
    let c = b.firstChild,
      g = c.getContext('2d');
    (g.clearRect(0, 0, 112, 112),
      (g.fillStyle = INK2),
      g.beginPath(),
      g.arc(56, 56, 54, 0, 7),
      g.fill(),
      (g.fillStyle = S.charge >= 1 ? AMBER2 : '#a9674a'),
      g.beginPath(),
      g.moveTo(56, 56),
      g.arc(56, 56, 46, -PI11 / 2, -PI11 / 2 + S.charge * 2 * PI11),
      g.fill(),
      (g.fillStyle = INK2),
      g.beginPath(),
      g.ellipse(56, 56, 27, 23, 0.4, 0, 7),
      g.fill(),
      (g.fillStyle = '#c9a184'),
      g.beginPath(),
      g.ellipse(56, 56, 23, 19, 0.4, 0, 7),
      g.fill(),
      (g.fillStyle = '#8a6450'));
    for (let [x, y, r2] of [
      [47, 51, 7],
      [64, 61, 5],
      [60, 46, 3.5],
    ])
      (g.beginPath(), g.arc(x, y, r2, 0, 7), g.fill());
  }
  (squad(), chips(), G.plan && showPlan());
}
var prev = 0,
  slowN = 0;
var avg = 16,
  frameN = 0;
function tick(now) {
  requestAnimationFrame(tick);
  let raw = min13(250, now - prev);
  ((prev = now),
    loop(min13(0.1, raw / 1e3)),
    document.visibilityState === 'visible' &&
      frameN++ > 40 &&
      raw < 200 &&
      ((avg += (raw - avg) * 0.05),
      avg > 27 && ++slowN > 70 && view.quality > 0.34
        ? ((view.quality = max13(0.34, view.quality * 0.78)), (slowN = 0), (avg = 20))
        : avg <= 24 && (slowN = 0)));
}
function loop(dt) {
  let s = G.s;
  if (!s) return;
  let run2 = G.mode === 'play' || G.mode === 'title' || G.mode === 'end';
  if (run2) {
    let slow = G.mode === 'end' ? 0.45 : G.mode === 'title' ? 0.8 : G.speed;
    G.acc += dt * slow;
    let n = 0;
    for (; G.acc >= DT && n++ < 6;) {
      if (((G.acc -= DT), step(s), G.mode !== 'end')) for (let a of G.ai) a.think(s, DT);
      (view.hear(s.events, s.time), hear(s.events), (s.events.length = 0));
    }
    n > 6 && (G.acc = 0);
  }
  if (((G.clock += dt), G.mode === 'title')) {
    let t = G.clock * 0.05,
      f2 = titleAim();
    ((view.aimAt.x = f2[0]),
      (view.aimAt.y = f2[1]),
      (view.look.yaw = sin12(t * 0.7) * 0.14),
      (view.look.pitch = -0.1),
      (view.aimAt.d = view.portrait ? 132 : 100));
  } else ((view.look.yaw = view.look.pitch = 0), steer(dt));
  (G.mode === 'end' && ((G.endT += dt), G.endT > 4.6 && $('#sheet').hidden && finish()),
    view.frame(s.time + (run2 ? G.acc - DT : 0), dt, run2 ? min13(1, G.acc / DT) : 1, G.sel, {
      pings: G.pings.map((p) => ({ ...p, t: p.t - G.clock + s.time + (run2 ? G.acc - DT : 0) })),
    }),
    (G.pings = G.pings.filter((p) => G.clock - p.t < 0.7)),
    overlay(),
    G.mode !== 'title' && (hud(), (G.n = (G.n || 0) + 1), G.n % 4 === 0 && drawMap(), G.n % 10 === 0 && deal()));
  let hot = s.shots.length;
  (music.heat(
    G.mode === 'title' ? 0.25 : min13(1, hot / 14 + (s.storm.on ? 0.15 : 0) + (G.alarms.some((a) => s.time - a.t < 8) ? 0.3 : 0)),
  ),
    music.tick());
}
var titleAim = () => (view.portrait ? [G.spot[0] - 9, G.spot[1]] : [G.spot[0] - 13, G.spot[1] + 17]);
function size() {
  (view.resize(innerWidth, innerHeight),
    (dpr = min13(2, devicePixelRatio || 1)),
    (ov.width = innerWidth * dpr),
    (ov.height = innerHeight * dpr),
    G.s && G.mode !== 'title' && sizeMap());
}
addEventListener('resize', size);
document.addEventListener('visibilitychange', () => {
  (document.hidden && G.mode === 'play' && pause(), (prev = performance.now()));
});
for (let e of ['gesturestart', 'dblclick']) document.addEventListener(e, (q) => q.preventDefault());
window.RT = { spawn, order, WORKS, addWork, halt };
window.game = {
  mkAI: createAI,
  G,
  view,
  start,
  demo,
  loop,
  step,
  order,
  tab,
  press,
  doPlan,
  place,
  train,
  fields,
  choose,
  command,
  startPlan,
  sizeMap,
  hear,
  DT,
  strike,
};
requestAnimationFrame(() =>
  setTimeout(() => {
    (size(),
      (art = view.portraits()),
      fields(),
      demo(),
      size(),
      window.CAPTURE
        ? loop(0.016)
        : requestAnimationFrame((t) => {
            ((prev = t), tick(t));
          }),
      $('#load').classList.add('off'),
      (window.ready = 1));
  }, 30),
);
